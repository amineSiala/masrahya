/*
 * Projecteur window: a dumb renderer. It draws three layers and plays the sound,
 * only when main tells it to, and reports started / ended / error back.
 *   bottom → top: scene image · cue picture (image | video | black) · NOIR
 */
(function () {
  'use strict';
  const api = window.api;
  const sceneLayer = document.getElementById('scene');
  const pictureLayer = document.getElementById('picture');
  const noirLayer = document.getElementById('noir');

  let master = 1;
  let sinkId = 'default';
  const sounds = new Map(); // instanceId -> volume controller
  let pictures = []; // entries currently in the picture layer: { el, instanceId, media }
  let pictureToken = 0; // bumps on every picture command: a slow decode never overrides a newer one
  let sceneToken = 0;
  const warm = { images: new Map(), sounds: new Map(), videos: new Map() }; // preloaded elements by URL

  const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
  const report = (channel, payload) => {
    try {
      api.send(channel, payload);
    } catch (_) {
      // main is gone: nothing to do
    }
  };
  const logError = (msg) => report('log', { level: 'error', msg: `output: ${msg}` });

  window.addEventListener('error', (e) => logError(e.message));
  window.addEventListener('unhandledrejection', (e) => logError(String((e.reason && e.reason.message) || e.reason)));
  document.addEventListener('keydown', (e) => {
    e.preventDefault();
    if (e.key === 'Escape') report('output:key', 'Escape');
  });
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => e.preventDefault());

  // ---- volume: one controller per playing element ------------------------------
  // Ramps run on setInterval, not requestAnimationFrame (rAF pauses when hidden).
  function controller(el, volume) {
    return { el, base: clamp01(volume), gain: 0, timer: null };
  }
  function applyVolume(m) {
    try {
      m.el.volume = clamp01(m.base * m.gain * master);
    } catch (_) {
      // element already released
    }
  }
  function ramp(m, target, sec, done) {
    clearInterval(m.timer);
    m.timer = null;
    if (!(sec > 0)) {
      m.gain = target;
      applyVolume(m);
      if (done) done();
      return;
    }
    const from = m.gain;
    const t0 = performance.now();
    m.timer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
      m.gain = from + (target - from) * k;
      applyVolume(m);
      if (k >= 1) {
        clearInterval(m.timer);
        m.timer = null;
        if (done) done();
      }
    }, 20);
  }
  function release(m) {
    clearInterval(m.timer);
    m.timer = null;
    releaseElement(m.el);
  }
  function releaseElement(el) {
    try {
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch (_) {
      // nothing to release
    }
  }
  function applySink(el) {
    if (typeof el.setSinkId !== 'function') return;
    const id = sinkId && sinkId !== 'default' ? sinkId : '';
    if (!id && !el.sinkId) return;
    el.setSinkId(id).catch((err) => logError(`setSinkId: ${err.message}`));
  }
  function errorText(el, err) {
    if (err && err.message) return err.message;
    const codes = { 1: 'aborted', 2: 'network', 3: 'decode', 4: 'format not supported' };
    return (el && el.error && (codes[el.error.code] || `code ${el.error.code}`)) || 'unknown';
  }

  function newAudio(url) {
    const a = new Audio();
    a.preload = 'auto';
    a.src = url;
    applySink(a);
    return a;
  }
  function newVideo(url) {
    const v = document.createElement('video');
    v.preload = 'auto';
    v.playsInline = true;
    v.src = url;
    applySink(v);
    return v;
  }
  function take(map, url, make) {
    const el = map.get(url);
    if (el) {
      map.delete(url);
      return el;
    }
    return make(url);
  }

  // ---- sounds ----------------------------------------------------------------
  function playSound({ instanceId, url, volume, fadeInSec, loop }) {
    const a = take(warm.sounds, url, newAudio);
    a.loop = !!loop;
    const m = controller(a, volume);
    m.gain = fadeInSec > 0 ? 0 : 1;
    applyVolume(m);
    sounds.set(instanceId, m);
    const mine = () => sounds.get(instanceId) === m;
    const fail = (err) => {
      if (!mine()) return;
      sounds.delete(instanceId);
      release(m);
      report('media:error', { instanceId, message: errorText(a, err) });
    };
    a.addEventListener('playing', function once() {
      a.removeEventListener('playing', once);
      if (mine()) report('media:started', { instanceId, durationSec: Number.isFinite(a.duration) ? a.duration : null });
    });
    a.addEventListener('ended', () => {
      if (!mine() || a.loop) return;
      sounds.delete(instanceId);
      release(m);
      report('media:ended', { instanceId });
    });
    a.addEventListener('error', () => fail());
    try {
      a.currentTime = 0;
    } catch (_) {
      // not loaded yet: starts at 0 anyway
    }
    const p = a.play();
    if (p && p.catch) p.catch(fail);
    if (fadeInSec > 0) ramp(m, 1, fadeInSec);
  }

  function stopSound({ instanceId, fadeSec }) {
    const m = sounds.get(instanceId);
    if (!m) return;
    sounds.delete(instanceId);
    ramp(m, 0, fadeSec, () => release(m));
  }

  // ---- pictures -----------------------------------------------------------------
  function fade(el, to, sec, delaySec) {
    el.style.transition = `opacity ${Math.max(0, sec || 0)}s linear ${Math.max(0, delaySec || 0)}s`;
    el.style.opacity = String(to);
  }

  function decode(img, ms) {
    return Promise.race([
      img.decode(),
      new Promise((resolve) => setTimeout(() => resolve('timeout'), ms)), // show it anyway
    ]);
  }

  function drop(entry) {
    if (entry.dropped) return;
    entry.dropped = true;
    if (entry.media) release(entry.media);
    else if (entry.el.tagName === 'VIDEO') releaseElement(entry.el);
    entry.el.remove();
    pictures = pictures.filter((p) => p !== entry);
  }

  async function showVisual({ instanceId, kind, url, fadeInSec, volume, loop }) {
    const token = ++pictureToken;
    let el;
    let m = null;
    if (kind === 'black') {
      el = document.createElement('div');
      el.className = 'item black';
    } else if (kind === 'image') {
      el = new Image();
      el.className = 'item';
      el.src = url;
      try {
        await decode(el, 3000);
      } catch (err) {
        report('media:error', { instanceId, message: `image: ${err.message}` });
        return;
      }
      if (token !== pictureToken) return; // a newer picture command won
    } else if (kind === 'video') {
      el = take(warm.videos, url, newVideo);
      el.className = 'item';
      el.loop = !!loop;
      m = controller(el, volume);
      m.gain = fadeInSec > 0 ? 0 : 1;
      applyVolume(m);
      const current = () => pictures.some((p) => p.el === el && !p.dropped);
      el.addEventListener('playing', function once() {
        el.removeEventListener('playing', once);
        report('media:started', { instanceId, durationSec: Number.isFinite(el.duration) ? el.duration : null });
      });
      // The last frame stays on screen; main decides what comes next (scene, freeze, black)
      el.addEventListener('ended', () => {
        if (!el.loop && current()) report('media:ended', { instanceId });
      });
      const fail = (err) => {
        if (!current()) return;
        const entry = pictures.find((p) => p.el === el);
        if (entry) drop(entry);
        report('media:error', { instanceId, message: errorText(el, err) });
      };
      el.addEventListener('error', () => fail());
      try {
        el.currentTime = 0;
      } catch (_) {
        // starts at 0 anyway
      }
      const p = el.play();
      if (p && p.catch) p.catch(fail);
      if (fadeInSec > 0) ramp(m, 1, fadeInSec);
    } else {
      return;
    }

    const older = pictures.slice();
    const entry = { el, instanceId, media: m };
    el.style.opacity = '0';
    pictureLayer.appendChild(el);
    pictures.push(entry);
    void el.offsetWidth; // commit opacity 0 so the fade really runs
    fade(el, 1, fadeInSec);
    // Old pictures stay underneath until the new one is opaque: a true crossfade
    for (const o of older) if (o.media) ramp(o.media, 0, Math.max(fadeInSec, 0.3));
    setTimeout(() => older.forEach(drop), Math.max(0, fadeInSec) * 1000 + 60);
  }

  function clearVisual({ fadeSec }) {
    pictureToken++;
    const olds = pictures.slice();
    for (const o of olds) {
      fade(o.el, 0, fadeSec);
      if (o.media) ramp(o.media, 0, fadeSec);
      setTimeout(() => drop(o), Math.max(0, fadeSec) * 1000 + 60);
    }
  }

  // Scene image: the old one fades to black, then the new one fades in.
  // oldCovered: a cue picture hides the old image; it goes at once, so it never shows
  // through that picture as it fades out. The new image still waits fadeOutSec.
  async function showScene({ url, fadeOutSec, fadeInSec, oldCovered }) {
    const token = ++sceneToken;
    const olds = Array.from(sceneLayer.children);
    for (const o of olds) {
      fade(o, 0, oldCovered ? 0 : fadeOutSec);
      setTimeout(() => o.remove(), Math.max(0, fadeOutSec) * 1000 + 60);
    }
    if (!url) return;
    const t0 = performance.now();
    const img = new Image();
    img.className = 'item';
    img.src = url;
    try {
      await decode(img, 3000);
    } catch (err) {
      report('media:error', { instanceId: 'scene', message: `image: ${err.message}` });
      return;
    }
    if (token !== sceneToken) return;
    img.style.opacity = '0';
    sceneLayer.appendChild(img);
    void img.offsetWidth;
    const waited = (performance.now() - t0) / 1000;
    fade(img, 1, fadeInSec, olds.length ? Math.max(0, fadeOutSec - waited) : 0);
  }

  function setNoir({ on, fadeSec }) {
    fade(noirLayer, on ? 1 : 0, fadeSec);
  }

  function setMaster({ value }) {
    master = clamp01(value);
    for (const m of sounds.values()) applyVolume(m);
    for (const p of pictures) if (p.media) applyVolume(p.media);
  }

  // Warm up the scene's media; release what the previous scene used.
  function preload({ images = [], sounds: soundUrls = [], videos = [] }) {
    sync(warm.images, images, (u) => {
      const i = new Image();
      i.src = u;
      i.decode().catch(() => {});
      return i;
    }, () => {});
    sync(warm.sounds, soundUrls, newAudio, releaseElement);
    sync(warm.videos, videos, (u) => {
      const v = newVideo(u);
      v.load();
      return v;
    }, releaseElement);
  }
  function sync(map, urls, make, dispose) {
    const wanted = new Set(urls);
    for (const [u, el] of map) {
      if (!wanted.has(u)) {
        map.delete(u);
        dispose(el);
      }
    }
    for (const u of wanted) if (!map.has(u)) map.set(u, make(u));
  }

  function applySettings({ imageFit, audioOutputDeviceId, mode }) {
    document.documentElement.style.setProperty('--fit', imageFit === 'cover' ? 'cover' : 'contain');
    document.body.classList.toggle('test-mode', mode !== 'projector');
    const next = audioOutputDeviceId || 'default';
    if (next !== sinkId) {
      sinkId = next;
      for (const m of sounds.values()) applySink(m.el);
      for (const p of pictures) if (p.media) applySink(p.el);
      for (const map of [warm.sounds, warm.videos]) for (const el of map.values()) applySink(el);
    }
  }

  const handlers = {
    'scene:show': showScene,
    'visual:show': showVisual,
    'visual:clear': clearVisual,
    'sound:play': playSound,
    'sound:stop': stopSound,
    'noir:set': setNoir,
    'master:volume': setMaster,
    preload,
    settings: applySettings,
  };

  api.on('out', ({ cmd, payload }) => {
    const handler = handlers[cmd];
    if (!handler) return logError(`unknown command ${cmd}`);
    try {
      const r = handler(payload || {});
      if (r && typeof r.catch === 'function') r.catch((err) => logError(`${cmd}: ${err.message}`));
    } catch (err) {
      logError(`${cmd}: ${err.message}`);
    }
  });

  report('output:ready');
})();
