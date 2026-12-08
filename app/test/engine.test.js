'use strict';
// One test per engine rule (MASTER_PROMPT §4), driven by a fake clock.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createEngine } = require('../src/main/engine');

function fakeClock() {
  let t = 0;
  let seq = 0;
  const timers = new Map();
  return {
    now: () => t,
    setTimeout(fn, ms) {
      const id = ++seq;
      timers.set(id, { at: t + Math.max(0, ms), fn, seq: id });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    advance(ms) {
      const end = t + ms;
      for (;;) {
        let next = null;
        for (const [id, tm] of timers) {
          if (tm.at <= end && (!next || tm.at < next.at || (tm.at === next.at && tm.seq < next.seq))) next = { id, ...tm };
        }
        if (!next) break;
        timers.delete(next.id);
        t = next.at;
        next.fn();
      }
      t = end;
    },
    count: () => timers.size,
  };
}

function setup(scenes, { files = null, settings = {}, resolve = null } = {}) {
  const clock = fakeClock();
  const cmds = [];
  const events = [];
  const engine = createEngine({
    clock,
    out: (cmd, payload) => cmds.push({ cmd, ...payload }),
    resolve: resolve || ((rel) => (files === null || files.includes(rel) ? `file:///show/${rel}` : null)),
    emit: (ev) => {
      if (ev.type !== 'state') events.push(ev);
    },
  });
  engine.setShow({ settings: { stopFadeSec: 1, masterVolume: 1, ...settings }, scenes });
  const of = (cmd) => cmds.filter((c) => c.cmd === cmd);
  const reset = () => cmds.splice(0);
  return { engine, clock, cmds, events, of, reset };
}

const snd = (id, file, o = {}) => ({ id, type: 'sound', file: `media/sounds/${file}`, ...o });
const img = (id, file, o = {}) => ({ id, type: 'image', file: `media/images/${file}`, ...o });
const vid = (id, file, o = {}) => ({ id, type: 'video', file: `media/videos/${file}`, ...o });
const stopKept = (id, o = {}) => ({ id, type: 'stopKept', target: 'all', ...o });
const black = (id, o = {}) => ({ id, type: 'fadeToBlack', ...o });
const cue = (id, actions, o = {}) => ({ id, note: id, trigger: `top ${id}`, actions, ...o });
const scene = (id, cues, o = {}) => ({ id, label: id, name: `scène ${id}`, image: null, cues, ...o });
const SEC = 1000;

test('1.1 a second click on the same cue within 1 s is ignored', () => {
  const { engine, clock, of } = setup([scene('s1', [cue('c1', [snd('a', 'porte.wav')])])]);
  engine.openScene('s1');
  assert.equal(engine.fireCue('s1', 'c1'), true);
  clock.advance(500);
  assert.equal(engine.fireCue('s1', 'c1'), false);
  assert.equal(of('sound:play').length, 1);
  clock.advance(600);
  assert.equal(engine.fireCue('s1', 'c1'), true);
  assert.equal(of('sound:play').length, 2);
});

test('1.2 firing a cue cancels the pending actions of earlier cues', () => {
  const { engine, clock, of } = setup([scene('s1', [cue('c1', [snd('a', 'humvee.mp3', { delaySec: 5 })]), cue('c2', [])])]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  clock.advance(2 * SEC);
  engine.fireCue('s1', 'c2');
  clock.advance(10 * SEC);
  assert.equal(of('sound:play').length, 0);
});

test('1.3 a cue fades out what is not kept; the picture goes back to the scene image', () => {
  const { engine, of, reset } = setup([
    scene('s1', [cue('c1', [snd('k', 'drone.mp3', { keep: true, loop: true }), snd('b', 'toc.wav'), img('i', 'photo.jpg')]), cue('c2', [])]),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  const [kept, plain] = of('sound:play');
  reset();
  engine.fireCue('s1', 'c2');
  assert.deepEqual(of('sound:stop').map((c) => c.instanceId), [plain.instanceId]);
  assert.equal(of('sound:stop')[0].fadeSec, 1);
  assert.equal(of('visual:clear').length, 1);
  assert.ok(engine.getState().enCours.some((e) => e.id === kept.instanceId && e.kept));
});

test('1.4 re-firing a cue replaces its own kept items instead of doubling them', () => {
  const { engine, clock, of } = setup([scene('s1', [cue('c1', [snd('h', 'helico.mp3', { keep: true, loop: true, delaySec: 10 })])])]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  clock.advance(10 * SEC);
  const first = of('sound:play')[0];
  clock.advance(2 * SEC);
  engine.fireCue('s1', 'c1');
  assert.deepEqual(of('sound:stop').map((c) => c.instanceId), [first.instanceId]);
  clock.advance(10 * SEC);
  const sounds = engine.getState().enCours.filter((e) => e.kind === 'sound');
  assert.equal(sounds.length, 1);
  assert.notEqual(sounds[0].id, first.instanceId);
});

test('1.5 each action starts at its own delay, each firing gets new instance ids', () => {
  const { engine, clock, of } = setup([
    scene('s1', [cue('c1', [snd('a', 'a.wav'), snd('b', 'b.wav', { delaySec: 2.5 }), img('i', 'i.jpg', { delaySec: 4 })])]),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  assert.equal(of('sound:play').length, 1);
  clock.advance(2499);
  assert.equal(of('sound:play').length, 1);
  clock.advance(1);
  assert.equal(of('sound:play').length, 2);
  clock.advance(1500);
  assert.equal(of('visual:show').length, 1);
  const firstIds = of('sound:play').map((c) => c.instanceId);
  clock.advance(2 * SEC);
  engine.fireCue('s1', 'c1');
  const again = of('sound:play').slice(2)[0];
  assert.ok(!firstIds.includes(again.instanceId));
});

test('2 a new picture replaces the current one, even kept; the same file is left untouched', () => {
  const { engine, of, reset } = setup([
    scene('s1', [cue('c1', [img('i1', 'a.jpg', { keep: true })]), cue('c2', [img('i2', 'b.jpg')]), cue('c3', [img('i3', 'b.jpg')])]),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  reset();
  engine.fireCue('s1', 'c2');
  assert.equal(of('visual:clear').length, 0, 'crossfade, no dip to the scene image');
  assert.equal(of('visual:show').length, 1);
  assert.equal(of('visual:show')[0].url, 'file:///show/media/images/b.jpg');
  reset();
  engine.fireCue('s1', 'c3');
  assert.equal(of('visual:show').length, 0);
  assert.equal(of('visual:clear').length, 0);
  const pics = engine.getState().enCours.filter((e) => e.kind === 'image');
  assert.equal(pics.length, 1);
  assert.equal(pics[0].cueNumber, 3);
});

test('3 stopKept only stops what was kept before its cue (all, or one action)', () => {
  const { engine, clock, of } = setup([
    scene('s1', [
      cue('c1', [snd('k1', 'one.wav', { keep: true, loop: true }), img('p1', 'cave.jpg', { keep: true })]),
      cue('c2', [stopKept('x', { fadeSec: 2, delaySec: 1 }), snd('k2', 'two.wav', { keep: true, loop: true })]),
      cue('c3', [stopKept('y', { target: 'k2' })]),
    ]),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  const k1 = of('sound:play')[0];
  engine.fireCue('s1', 'c2');
  const k2 = of('sound:play')[1];
  assert.equal(of('sound:stop').length, 0);
  clock.advance(SEC);
  assert.deepEqual(of('sound:stop').map((c) => [c.instanceId, c.fadeSec]), [[k1.instanceId, 2]]);
  assert.equal(of('visual:clear').length, 1, 'the kept picture stops too');
  engine.fireCue('s1', 'c3');
  assert.equal(of('sound:stop')[1].instanceId, k2.instanceId);
});

test('4 kept items survive cues; they stop on ✕, STOP and scene change unless letKeptContinue', () => {
  const { engine, of } = setup([
    scene('s1', [cue('c1', [snd('k', 'drone.mp3', { keep: true, loop: true })]), cue('c2', [])]),
    scene('s2', [cue('c1b', [])], { letKeptContinue: true }),
    scene('s3', [cue('c1c', [])]),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  engine.fireCue('s1', 'c2');
  engine.openScene('s2');
  assert.equal(of('sound:stop').length, 0);
  engine.openScene('s3');
  assert.equal(of('sound:stop').length, 1);

  const b = setup([scene('s1', [cue('c1', [snd('k', 'drone.mp3', { keep: true })]), cue('c2', [snd('k2', 'b.mp3', { keep: true })])])]);
  b.engine.openScene('s1');
  b.engine.fireCue('s1', 'c1');
  b.engine.fireCue('s1', 'c2');
  const [first, second] = b.of('sound:play');
  assert.equal(b.engine.stopItem(first.instanceId), true);
  assert.deepEqual(b.of('sound:stop').map((c) => c.instanceId), [first.instanceId]);
  b.engine.stopAll();
  assert.deepEqual(b.of('sound:stop').map((c) => c.instanceId), [first.instanceId, second.instanceId]);
});

test('5 openScene cancels pending actions, shows its image (black if none, untouched if same) and auto-starts cue 1', () => {
  const { engine, clock, of, reset } = setup([
    scene('s1', [cue('c1', [snd('late', 'late.wav', { delaySec: 5 })])], { image: 'media/images/a.jpg' }),
    scene('s2', [cue('c2', [])], { image: null }),
    scene('s3', [cue('c3', [snd('auto', 'auto.wav')]), cue('c4', [])], { image: 'media/images/a.jpg', autoStartFirstCue: true }),
    scene('s4', [cue('c5', [])], { image: 'media/images/a.jpg' }),
  ]);
  engine.openScene('s1');
  assert.equal(of('scene:show')[0].url, 'file:///show/media/images/a.jpg');
  assert.equal(of('preload').length, 1);
  engine.fireCue('s1', 'c1');
  engine.openScene('s2');
  clock.advance(10 * SEC);
  assert.equal(of('sound:play').length, 0, 'pending action cancelled');
  assert.equal(of('scene:show')[1].url, null);
  reset();
  engine.openScene('s3');
  assert.equal(of('sound:play').length, 1, 'cue 1 auto-started');
  assert.equal(engine.getState().next.number, 2);
  reset();
  clock.advance(2 * SEC);
  engine.openScene('s4');
  assert.equal(of('scene:show').length, 0, 'same image stays untouched');
});

test('5b after a noir cue, the next scene hides the old scene image at once (no ghost through the fading black)', () => {
  const { engine, clock, of, reset } = setup([
    scene('s1', [cue('c1', [black('b', { fadeSec: 1 })])], { image: 'media/images/a.jpg' }),
    scene('s2', [cue('c2', [])], { image: 'media/images/b.jpg' }),
    scene('s3', [cue('c3', [])], { image: null }),
  ]);
  engine.openScene('s1');
  assert.equal(of('scene:show')[0].oldCovered, false, 'nothing covers the first scene image');
  engine.fireCue('s1', 'c1');
  clock.advance(3 * SEC);
  reset();
  engine.lancer();
  assert.equal(of('visual:clear').length, 1, 'the black still fades out');
  assert.deepEqual(of('scene:show')[0], {
    cmd: 'scene:show',
    url: 'file:///show/media/images/b.jpg',
    fadeOutSec: 1,
    fadeInSec: 1,
    oldCovered: true,
  });
  clock.advance(2 * SEC);
  reset();
  engine.openScene('s3');
  assert.equal(of('scene:show')[0].oldCovered, false, 'no picture: the old image fades out as before');
});

test('6 STOP fades everything out, kept items included; the scene image and NOIR stay', () => {
  const { engine, clock, of, reset } = setup([
    scene('s1', [cue('c1', [snd('k', 'k.mp3', { keep: true, loop: true }), img('p', 'p.jpg', { keep: true }), snd('d', 'd.wav', { delaySec: 3 })])], {
      image: 'media/images/fond.jpg',
    }),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  engine.toggleNoir();
  reset();
  engine.stopAll();
  assert.equal(of('sound:stop').length, 1);
  assert.equal(of('visual:clear').length, 1);
  assert.equal(of('scene:show').length, 0);
  clock.advance(5 * SEC);
  assert.equal(of('sound:play').length, 0);
  assert.equal(engine.getState().noir, true);
});

test('7 NOIR toggles a black overlay and leaves the sound alone', () => {
  const { engine, of } = setup([scene('s1', [cue('c1', [snd('a', 'a.wav')])])]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  engine.toggleNoir();
  assert.equal(of('noir:set')[0].on, true);
  engine.toggleNoir();
  assert.equal(of('noir:set')[1].on, false);
  assert.equal(of('sound:stop').length, 0);
});

test('8 fadeToBlack is a picture: it replaces the kept picture and the next cue clears it', () => {
  const { engine, of, reset } = setup([
    scene('s1', [cue('c1', [img('i', 'a.jpg', { keep: true })]), cue('c2', [black('b', { fadeSec: 2 })]), cue('c3', [])]),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  reset();
  engine.fireCue('s1', 'c2');
  assert.deepEqual(of('visual:show').map((c) => [c.kind, c.fadeInSec]), [['black', 2]]);
  reset();
  engine.fireCue('s1', 'c3');
  assert.equal(of('visual:clear').length, 1);
});

test('9 video end: back to the scene image, freeze, black; a loop never ends', () => {
  const { engine, clock, of, reset } = setup([
    scene('s1', [
      cue('c1', [vid('v1', 'a.mp4')]),
      cue('c2', [vid('v2', 'b.mp4', { onEnd: 'freeze' })]),
      cue('c3', [vid('v3', 'c.mp4', { onEnd: 'black' })]),
      cue('c4', [vid('v4', 'd.mp4', { loop: true })]),
    ]),
  ]);
  engine.openScene('s1');
  const step = (cueId) => {
    clock.advance(2 * SEC);
    engine.fireCue('s1', cueId);
    const id = of('visual:show').at(-1).instanceId;
    reset();
    engine.onMediaEnded(id);
  };
  step('c1');
  assert.equal(of('visual:clear').length, 1);
  step('c2');
  assert.equal(of('visual:clear').length + of('visual:show').length, 0);
  step('c3');
  assert.equal(of('visual:show')[0].kind, 'black');
  step('c4');
  assert.equal(of('visual:clear').length + of('visual:show').length, 0);
});

test('10 an empty cue is valid: it only clears what was playing', () => {
  const { engine, of, reset } = setup([scene('s1', [cue('c1', [snd('a', 'tel.mp3', { loop: true })]), cue('c2', [])])]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  reset();
  assert.equal(engine.fireCue('s1', 'c2'), true);
  assert.equal(of('sound:stop').length, 1);
  assert.equal(of('sound:play').length + of('visual:show').length, 0);
});

test('11 a missing file is skipped, flags the cue and never throws', () => {
  const { engine, of, events } = setup([scene('s1', [cue('c1', [snd('m', 'absent.wav'), snd('o', 'ok.wav')])])], {
    files: ['media/sounds/ok.wav'],
  });
  engine.openScene('s1');
  assert.equal(engine.getState().scene.cues[0].warning, true);
  engine.fireCue('s1', 'c1');
  assert.equal(of('sound:play').length, 1);
  assert.equal(events.filter((e) => e.type === 'missing').length, 1);
  assert.equal(events[0].cueNumber, 1);

  const broken = setup([scene('s1', [cue('c1', [snd('a', 'a.wav')])])], {
    resolve: () => {
      throw new Error('disk on fire');
    },
  });
  broken.engine.openScene('s1');
  assert.doesNotThrow(() => broken.engine.fireCue('s1', 'c1'));
  assert.equal(broken.of('sound:play').length, 0);
});

test('12 PROCHAIN follows the last fired cue, then LANCER opens the next scene', () => {
  const { engine, clock } = setup([
    scene('s1', [cue('a1', []), cue('a2', []), cue('a3', [])]),
    scene('s2', [cue('b1', []), cue('b2', [])], { autoStartFirstCue: true }),
  ]);
  engine.openScene('s1');
  clock.advance(2 * SEC);
  assert.equal(engine.getState().next.number, 1);
  assert.equal(engine.lancer(), true);
  assert.equal(engine.getState().next.number, 2);
  clock.advance(500);
  assert.equal(engine.lancer(), false, 'guard: 1 s after any firing');
  clock.advance(600);
  engine.fireCue('s1', 'a3'); // a numbered button moves PROCHAIN too
  assert.deepEqual(engine.getState().next, { type: 'scene', id: 's2', label: 's2', name: 'scène s2' });
  clock.advance(1100);
  assert.equal(engine.lancer(), true);
  assert.equal(engine.getState().scene.id, 's2');
  assert.equal(engine.getState().next.number, 2, 'cue 1 auto-started');
});

test('12b LANCER never opens the next scene while a countdown runs, and a double-tap never opens AND fires', () => {
  const { engine, clock, of } = setup([
    scene('s1', [cue('c1', [snd('x', 'explosion.mp3', { delaySec: 2.5 })])]),
    scene('s2', [cue('d1', [snd('y', 'y.wav')])]),
  ]);
  engine.openScene('s1');
  clock.advance(1100);
  engine.fireCue('s1', 'c1');
  clock.advance(1200);
  assert.equal(engine.getState().nextBlocked, true);
  assert.equal(engine.lancer(), false);
  assert.equal(engine.nextScene(), false);
  clock.advance(1500);
  assert.equal(of('sound:play').length, 1, 'the explosion still happens');
  assert.equal(engine.lancer(), true);
  assert.equal(engine.getState().scene.id, 's2');
  clock.advance(300);
  assert.equal(engine.lancer(), false);
  assert.equal(of('sound:play').length, 1);
});

test('13 the state lists playing and pending items with their remaining time', () => {
  const { engine, clock, of } = setup([scene('s1', [cue('c1', [snd('a', 'a.wav'), snd('b', 'b.wav', { delaySec: 4, keep: true })])])]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  engine.onMediaStarted(of('sound:play')[0].instanceId, 10);
  clock.advance(2 * SEC);
  const s = engine.getState();
  const playing = s.enCours.find((e) => !e.pending);
  const waiting = s.enCours.find((e) => e.pending);
  assert.equal(playing.name, 'a.wav');
  assert.equal(Math.round(playing.remainingSec), 8);
  assert.equal(waiting.name, 'b.wav');
  assert.equal(Math.round(waiting.remainingSec), 2);
  assert.equal(s.scene.cues[0].status, 'playing');
  assert.equal(Math.round(s.scene.cues[0].countdownSec), 2);
});

test('no orphan timers remain after STOP or a scene change', () => {
  const { engine, clock } = setup([
    scene('s1', [cue('c1', [snd('a', 'a.wav', { delaySec: 5 }), img('b', 'b.jpg', { delaySec: 3 }), stopKept('c', { delaySec: 2 })])]),
    scene('s2', []),
  ]);
  engine.openScene('s1');
  engine.fireCue('s1', 'c1');
  assert.equal(clock.count(), 3);
  engine.stopAll();
  assert.equal(clock.count(), 0);
  clock.advance(2 * SEC);
  engine.fireCue('s1', 'c1');
  assert.equal(clock.count(), 3);
  engine.openScene('s2');
  assert.equal(clock.count(), 0);
});
