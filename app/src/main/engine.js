'use strict';
/*
 * Cue engine: the brain of the show.
 *
 * Kept pure on purpose (no Electron, no fs): the clock, the output port and the
 * file resolver are injected, so every rule of MASTER_PROMPT §4 can be unit-tested
 * with a fake clock. The engine never throws to its caller: a broken action is
 * skipped and reported through emit().
 *
 *   clock   { now(): ms, setTimeout(fn, ms): handle, clearTimeout(handle) }
 *   out     (cmd, payload) => void        commands for the Projecteur window
 *   resolve (relPath, kind) => url|null   kind: 'sound' | 'image' | 'video'
 *   emit    (event) => void               { type: 'state' | 'missing' | 'mediaError' | 'error', ... }
 */

const GUARD_MS = 1000; // double-click guard, and LANCER guard (CONTEXT §7 rule 9)
const NOIR_FADE_SEC = 0.5;
const PICTURE_TYPES = new Set(['image', 'video', 'fadeToBlack']);
const FILE_TYPES = new Set(['sound', 'image', 'video']);

const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const baseName = (p) => String(p || '').split(/[\\/]/).pop();

function createEngine({ clock, out, resolve, emit = () => {} }) {
  let show = { settings: {}, scenes: [] };
  let seq = 0;
  const newId = (prefix) => `${prefix}${++seq}`;

  const st = {
    sceneId: null,
    sceneOpenedAt: -Infinity,
    sceneImageUrl: null, // what the scene layer shows (null = black)
    picture: null, // the cue picture on top of the scene image (image | video | black)
    sounds: new Map(), // instanceId -> sound instance
    pending: new Map(), // pendingId -> delayed action not started yet
    noir: false,
    lastFire: new Map(), // cueId -> time of the last accepted click
    lastAnyFireAt: -Infinity, // last cue firing or scene opening (LANCER guard)
    lastFiredIndex: -1, // in the current scene: drives PROCHAIN
    fired: new Set(), // cueIds fired since the scene opened
    problems: new Set(), // cueIds that hit a missing/unplayable file since the scene opened
  };

  const settings = () => show.settings || {};
  const stopFade = () => Math.max(0, num(settings().stopFadeSec, 1));
  const masterVolume = () => clamp01(num(settings().masterVolume, 1));
  const scenes = () => (Array.isArray(show.scenes) ? show.scenes : []);
  const sceneById = (id) => scenes().find((s) => s.id === id) || null;
  const currentScene = () => sceneById(st.sceneId);
  const cuesOf = (scene) => (scene && Array.isArray(scene.cues) ? scene.cues : []);
  const actionsOf = (cue) => (cue && Array.isArray(cue.actions) ? cue.actions : []);

  function safeEmit(ev) {
    try {
      emit(ev);
    } catch (_) {
      // a listener problem must never break the show
    }
  }
  const changed = () => safeEmit({ type: 'state' });

  function send(cmd, payload) {
    try {
      out(cmd, payload);
    } catch (err) {
      safeEmit({ type: 'error', message: `output ${cmd}: ${(err && err.message) || err}` });
    }
  }

  function safeResolve(file, kind) {
    if (!file) return null;
    try {
      return resolve(file, kind) || null;
    } catch (err) {
      safeEmit({ type: 'error', message: `resolve ${file}: ${(err && err.message) || err}` });
      return null;
    }
  }
  const resolveAction = (a) => (FILE_TYPES.has(a.type) ? safeResolve(a.file, a.type) : null);

  // Where a cue lives (for messages): { scene, cue, number }
  function cueRef(cueId) {
    for (const s of scenes()) {
      const i = cuesOf(s).findIndex((c) => c.id === cueId);
      if (i >= 0) return { scene: s, cue: s.cues[i], number: i + 1 };
    }
    return null;
  }

  function reportMissing(action, cueId) {
    st.problems.add(cueId);
    const ref = cueRef(cueId);
    safeEmit({
      type: 'missing',
      file: action.file || '',
      kind: action.type,
      sceneLabel: ref ? ref.scene.label : '',
      cueNumber: ref ? ref.number : null,
    });
  }

  // ---- low-level output helpers ------------------------------------------

  function stopSound(inst, fadeSec) {
    st.sounds.delete(inst.instanceId);
    send('sound:stop', { instanceId: inst.instanceId, fadeSec });
  }

  function clearPicture(fadeSec) {
    st.picture = null;
    send('visual:clear', { fadeSec });
  }

  function cancelAllPending() {
    for (const p of st.pending.values()) clock.clearTimeout(p.timer);
    st.pending.clear();
  }

  // ---- actions --------------------------------------------------------------

  function playSound(action, cueId) {
    const url = resolveAction(action);
    if (!url) return reportMissing(action, cueId);
    const inst = {
      instanceId: newId('s'),
      kind: 'sound',
      cueId,
      actionId: action.id,
      keep: !!action.keep,
      loop: !!action.loop,
      name: baseName(action.file),
      startedAt: clock.now(),
      durationSec: null,
    };
    st.sounds.set(inst.instanceId, inst);
    send('sound:play', {
      instanceId: inst.instanceId,
      url,
      volume: clamp01(num(action.volume, 1)),
      fadeInSec: Math.max(0, num(action.fadeInSec, 0)),
      loop: inst.loop,
    });
  }

  // Rule 2: a picture action replaces the current cue picture (kept or not) with a
  // crossfade. The same image (or black) already on screen is left untouched.
  // A video is always (re)started from the beginning.
  function showPicture(action, cueId) {
    let kind = 'black';
    let url = null;
    if (action.type !== 'fadeToBlack') {
      url = resolveAction(action);
      if (!url) return reportMissing(action, cueId);
      kind = action.type;
    }
    const key = kind === 'black' ? 'black' : url;
    const keep = kind !== 'black' && !!action.keep;
    const cur = st.picture;
    if (cur && kind !== 'video' && cur.key === key) {
      cur.cueId = cueId;
      cur.actionId = action.id;
      cur.keep = keep;
      return;
    }
    const fadeInSec = Math.max(0, kind === 'black' ? num(action.fadeSec, 2) : num(action.fadeInSec, 0.5));
    const inst = {
      instanceId: newId('p'),
      kind,
      key,
      url,
      cueId,
      actionId: action.id,
      keep,
      loop: kind === 'video' && !!action.loop,
      onEnd: ['scene', 'freeze', 'black'].includes(action.onEnd) ? action.onEnd : 'scene',
      name: kind === 'black' ? '' : baseName(action.file),
      startedAt: clock.now(),
      durationSec: null,
      ended: false,
    };
    st.picture = inst;
    send('visual:show', {
      instanceId: inst.instanceId,
      kind,
      url,
      fadeInSec,
      volume: kind === 'video' ? clamp01(num(action.volume, 1)) : 0,
      loop: inst.loop,
    });
  }

  // Rule 3: only items that were kept BEFORE this action's cue fired.
  function stopKept(action, keptBefore) {
    const target = action.target || 'all';
    const fade = Math.max(0, num(action.fadeSec, stopFade()));
    const hit = (inst) => keptBefore.has(inst.instanceId) && (target === 'all' || inst.actionId === target);
    for (const s of [...st.sounds.values()]) if (hit(s)) stopSound(s, fade);
    if (st.picture && hit(st.picture)) clearPicture(fade);
  }

  function runAction(action, cueId, keptBefore) {
    try {
      switch (action.type) {
        case 'sound':
          return playSound(action, cueId);
        case 'image':
        case 'video':
        case 'fadeToBlack':
          return showPicture(action, cueId);
        case 'stopKept':
          return stopKept(action, keptBefore);
        default:
          safeEmit({ type: 'error', message: `unknown action type "${action.type}" (${action.id})` });
      }
    } catch (err) {
      safeEmit({ type: 'error', message: `action ${action.id}: ${(err && err.stack) || err}` });
    }
  }

  function schedule(action, cueId, keptBefore, delaySec) {
    const pendingId = newId('w');
    const sceneId = st.sceneId;
    const timer = clock.setTimeout(() => {
      st.pending.delete(pendingId);
      if (st.sceneId === sceneId) runAction(action, cueId, keptBefore);
      changed();
    }, Math.round(delaySec * 1000));
    st.pending.set(pendingId, {
      pendingId,
      timer,
      cueId,
      actionId: action.id,
      type: action.type,
      name: action.file ? baseName(action.file) : '',
      dueAt: clock.now() + delaySec * 1000,
    });
  }

  // ---- public intents ---------------------------------------------------------

  function fireCue(sceneId, cueId) {
    const scene = currentScene();
    if (!scene || scene.id !== sceneId) return false;
    const cues = cuesOf(scene);
    const index = cues.findIndex((c) => c.id === cueId);
    if (index < 0) return false;
    const cue = cues[index];

    // 1.1 double-click guard
    const now = clock.now();
    const last = st.lastFire.get(cue.id);
    if (last !== undefined && now - last < GUARD_MS) return false;
    st.lastFire.set(cue.id, now);
    st.lastAnyFireAt = now;
    st.lastFiredIndex = index;
    st.fired.add(cue.id);

    // Snapshot for stopKept (rule 3): kept items from other cues, active right now.
    const keptBefore = new Set();
    for (const s of st.sounds.values()) if (s.keep && s.cueId !== cue.id) keptBefore.add(s.instanceId);
    if (st.picture && st.picture.keep && st.picture.cueId !== cue.id) keptBefore.add(st.picture.instanceId);

    // 1.2 cancel what earlier cues scheduled but did not start yet
    cancelAllPending();

    // 1.3 + 1.4 fade out everything except items kept by OTHER cues
    const fade = stopFade();
    for (const s of [...st.sounds.values()]) if (!s.keep || s.cueId === cue.id) stopSound(s, fade);
    const pic = st.picture;
    if (pic && (!pic.keep || pic.cueId === cue.id)) {
      // A picture shown right now crossfades over the old one (no dip to the scene image)
      const immediatePicture = actionsOf(cue).some(
        (a) => PICTURE_TYPES.has(a.type) && num(a.delaySec, 0) <= 0 && (a.type === 'fadeToBlack' || resolveAction(a))
      );
      if (!immediatePicture) clearPicture(fade);
    }

    // 1.5 schedule every action at its own delay
    for (const action of actionsOf(cue)) {
      const delaySec = Math.max(0, num(action.delaySec, 0));
      if (delaySec <= 0) runAction(action, cue.id, keptBefore);
      else schedule(action, cue.id, keptBefore, delaySec);
    }
    changed();
    return true;
  }

  function sceneMedia(scene) {
    const urls = { images: [], sounds: [], videos: [] };
    const add = (list, u) => {
      if (u && !list.includes(u)) list.push(u);
    };
    if (scene.image) add(urls.images, safeResolve(scene.image, 'image'));
    for (const cue of cuesOf(scene)) {
      for (const a of actionsOf(cue)) {
        const u = resolveAction(a);
        if (a.type === 'sound') add(urls.sounds, u);
        else if (a.type === 'image') add(urls.images, u);
        else if (a.type === 'video') add(urls.videos, u);
      }
    }
    return urls;
  }

  function openScene(sceneId) {
    const scene = sceneById(sceneId);
    if (!scene) return false;
    const now = clock.now();
    if (scene.id === st.sceneId && now - st.sceneOpenedAt < GUARD_MS) return false; // double-click
    const fade = stopFade();
    const carry = !!scene.letKeptContinue;

    cancelAllPending();
    // A cue picture (often the end-of-scene black) hides the old scene image. If both
    // faded out together, the old image would show through the fading picture for a moment.
    const oldCovered = !!st.picture;
    for (const s of [...st.sounds.values()]) if (!(carry && s.keep)) stopSound(s, fade);
    if (st.picture && !(carry && st.picture.keep)) clearPicture(fade);

    let url = null;
    if (scene.image) {
      url = safeResolve(scene.image, 'image');
      if (!url) {
        safeEmit({ type: 'missing', file: scene.image, kind: 'image', sceneLabel: scene.label, cueNumber: null });
      }
    }
    if (url !== st.sceneImageUrl) {
      // old scene image fades to black (or goes at once if a picture covers it), then the new one fades in
      send('scene:show', { url, fadeOutSec: fade, fadeInSec: fade, oldCovered });
      st.sceneImageUrl = url;
    }

    st.sceneId = scene.id;
    st.sceneOpenedAt = now;
    st.lastAnyFireAt = now; // a double-tap on LANCER never opens a scene AND fires its cue 1
    st.lastFiredIndex = -1;
    st.fired = new Set();
    st.problems = new Set();
    send('preload', sceneMedia(scene));
    changed();

    const cues = cuesOf(scene);
    if (scene.autoStartFirstCue && cues.length) fireCue(scene.id, cues[0].id);
    return true;
  }

  // PROCHAIN (rule 12): the cue after the most recently fired one, then the next scene.
  function nextInfo(scene) {
    if (!scene) return null;
    const cues = cuesOf(scene);
    const i = st.lastFiredIndex + 1;
    if (i < cues.length) return { type: 'cue', index: i, cue: cues[i] };
    const list = scenes();
    const si = list.indexOf(scene);
    if (si >= 0 && si + 1 < list.length) return { type: 'scene', scene: list[si + 1] };
    return { type: 'end' };
  }

  function lancer() {
    if (clock.now() - st.lastAnyFireAt < GUARD_MS) return false;
    const scene = currentScene();
    const next = nextInfo(scene);
    if (!next) return false;
    if (next.type === 'cue') return fireCue(scene.id, next.cue.id);
    // Never open the next scene while a countdown runs: it would cancel it (scene 11, cue 9)
    if (next.type === 'scene' && st.pending.size === 0) return openScene(next.scene.id);
    return false;
  }

  function nextScene() {
    if (clock.now() - st.lastAnyFireAt < GUARD_MS) return false;
    if (st.pending.size > 0) return false;
    const list = scenes();
    const scene = currentScene();
    const target = list[(scene ? list.indexOf(scene) : -1) + 1];
    return target ? openScene(target.id) : false;
  }

  function stopAll() {
    cancelAllPending();
    const fade = stopFade();
    for (const s of [...st.sounds.values()]) stopSound(s, fade);
    if (st.picture) clearPicture(fade);
    changed();
  }

  function toggleNoir() {
    st.noir = !st.noir;
    send('noir:set', { on: st.noir, fadeSec: NOIR_FADE_SEC });
    changed();
  }

  // ✕ in "En cours": one playing item, or one pending action
  function stopItem(id) {
    const fade = stopFade();
    if (st.sounds.has(id)) stopSound(st.sounds.get(id), fade);
    else if (st.picture && st.picture.instanceId === id) clearPicture(fade);
    else if (st.pending.has(id)) {
      clock.clearTimeout(st.pending.get(id).timer);
      st.pending.delete(id);
    } else return false;
    changed();
    return true;
  }

  function setMasterVolume(value) {
    const v = clamp01(num(Number(value), 1));
    if (!show.settings) show.settings = {};
    show.settings.masterVolume = v;
    send('master:volume', { value: v });
    changed();
  }

  // ---- events from the Projecteur window ------------------------------------

  function findInstance(id) {
    if (st.sounds.has(id)) return st.sounds.get(id);
    if (st.picture && st.picture.instanceId === id) return st.picture;
    return null;
  }

  function onMediaStarted(id, durationSec) {
    const inst = findInstance(id);
    if (!inst) return;
    inst.startedAt = clock.now();
    if (typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0) {
      inst.durationSec = durationSec;
    }
    changed();
  }

  // Rule 9: what happens when a video ends
  function onMediaEnded(id) {
    if (st.sounds.has(id)) {
      st.sounds.delete(id);
      changed();
      return;
    }
    const pic = st.picture;
    if (!pic || pic.instanceId !== id || pic.kind !== 'video' || pic.loop || pic.ended) return;
    pic.ended = true;
    if (pic.onEnd === 'black') {
      const inst = { ...pic, instanceId: newId('p'), kind: 'black', key: 'black', url: null, name: '', loop: false };
      st.picture = inst;
      send('visual:show', { instanceId: inst.instanceId, kind: 'black', url: null, fadeInSec: stopFade(), volume: 0, loop: false });
    } else if (pic.onEnd !== 'freeze') {
      clearPicture(stopFade()); // 'scene': back to the scene image
    }
    changed();
  }

  function onMediaError(id, message) {
    if (id === 'scene') {
      const scene = currentScene();
      safeEmit({ type: 'mediaError', file: scene ? baseName(scene.image) : '', message, sceneLabel: scene ? scene.label : '', cueNumber: null });
      return;
    }
    const inst = findInstance(id);
    if (!inst) return;
    st.problems.add(inst.cueId);
    const ref = cueRef(inst.cueId);
    safeEmit({ type: 'mediaError', file: inst.name, message, sceneLabel: ref ? ref.scene.label : '', cueNumber: ref ? ref.number : null });
    if (inst.kind === 'sound') st.sounds.delete(id);
    else clearPicture(stopFade());
    changed();
  }

  // The Projecteur window (re)loaded: it has nothing on screen, so start from a clean base.
  function outputReset() {
    st.sounds.clear();
    st.picture = null;
    send('scene:show', { url: st.sceneImageUrl, fadeOutSec: 0, fadeInSec: 0 });
    send('noir:set', { on: st.noir, fadeSec: 0 });
    send('master:volume', { value: masterVolume() });
    const scene = currentScene();
    if (scene) send('preload', sceneMedia(scene));
    changed();
  }

  // Media files appeared or disappeared: warm up the current scene again.
  function mediaChanged() {
    const scene = currentScene();
    if (scene) send('preload', sceneMedia(scene));
    changed();
  }

  function setShow(next) {
    show = next && typeof next === 'object' ? next : { settings: {}, scenes: [] };
    changed();
  }

  function hasActivity() {
    return st.pending.size > 0 || st.sounds.size > 0 || (!!st.picture && st.picture.kind === 'video' && !st.picture.ended);
  }

  // ---- state for the Régie ------------------------------------------------------

  function cueHasMissingFile(cue) {
    return actionsOf(cue).some((a) => FILE_TYPES.has(a.type) && !resolveAction(a));
  }

  function getState() {
    const now = clock.now();
    const scene = currentScene();
    const next = nextInfo(scene);
    const pending = [...st.pending.values()].sort((a, b) => a.dueAt - b.dueAt);
    const view = {
      scenes: scenes().map((s) => ({ id: s.id, label: s.label, name: s.name, current: s.id === st.sceneId })),
      scene: null,
      next: null,
      nextBlocked: false,
      enCours: [],
      noir: st.noir,
      masterVolume: masterVolume(),
      pendingCount: pending.length,
    };

    const cueNumber = (cueId) => {
      const i = cuesOf(scene).findIndex((c) => c.id === cueId);
      return i >= 0 ? i + 1 : null;
    };

    if (scene) {
      view.scene = {
        id: scene.id,
        label: scene.label,
        name: scene.name,
        cues: cuesOf(scene).map((c, i) => {
          const mine = pending.filter((p) => p.cueId === c.id);
          const playing =
            [...st.sounds.values()].some((s) => s.cueId === c.id) ||
            (!!st.picture && st.picture.cueId === c.id && st.picture.kind !== 'black');
          return {
            id: c.id,
            number: i + 1,
            note: c.note || '',
            trigger: c.trigger || '',
            status: playing ? 'playing' : mine.length ? 'pending' : st.fired.has(c.id) ? 'done' : 'idle',
            countdownSec: mine.length ? Math.max(0, (mine[0].dueAt - now) / 1000) : null,
            warning: st.problems.has(c.id) || cueHasMissingFile(c),
            next: !!next && next.type === 'cue' && next.index === i,
          };
        }),
      };
      if (next && next.type === 'cue') {
        view.next = { type: 'cue', id: next.cue.id, number: next.index + 1, note: next.cue.note || '', trigger: next.cue.trigger || '' };
      } else if (next && next.type === 'scene') {
        view.next = { type: 'scene', id: next.scene.id, label: next.scene.label, name: next.scene.name };
        view.nextBlocked = pending.length > 0;
      } else {
        view.next = { type: 'end' };
      }
    }

    const remaining = (inst) =>
      inst.loop || !inst.durationSec ? null : Math.max(0, inst.durationSec - (now - inst.startedAt) / 1000);
    if (st.picture) {
      const p = st.picture;
      view.enCours.push({
        id: p.instanceId, kind: p.kind, name: p.name, kept: p.keep, loop: p.loop, pending: false,
        remainingSec: p.kind === 'video' && !p.ended ? remaining(p) : null, cueNumber: cueNumber(p.cueId),
      });
    }
    for (const s of st.sounds.values()) {
      view.enCours.push({
        id: s.instanceId, kind: 'sound', name: s.name, kept: s.keep, loop: s.loop, pending: false,
        remainingSec: remaining(s), cueNumber: cueNumber(s.cueId),
      });
    }
    for (const p of pending) {
      view.enCours.push({
        id: p.pendingId, kind: p.type, name: p.name, kept: false, loop: false, pending: true,
        remainingSec: Math.max(0, (p.dueAt - now) / 1000), cueNumber: cueNumber(p.cueId),
      });
    }
    return view;
  }

  return {
    setShow,
    openScene,
    fireCue,
    lancer,
    nextScene,
    stopAll,
    toggleNoir,
    stopItem,
    setMasterVolume,
    onMediaStarted,
    onMediaEnded,
    onMediaError,
    outputReset,
    mediaChanged,
    hasActivity,
    getState,
  };
}

module.exports = { createEngine, GUARD_MS, NOIR_FADE_SEC };
