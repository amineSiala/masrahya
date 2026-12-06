'use strict';
// File finding (rule 11), the missing-files list, show.json defaults, and the seeded show.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const FR = require('../src/shared/fr');
const { buildIndex, findMedia, listMissing, formatMissing } = require('../src/main/media-files');
const { normalizeShow } = require('../src/main/show-store');

const index = buildIndex([
  'media/sounds/helicoptere.wav',
  'media/images/S01-Maison.JPG',
  'media/images/drone-lointain.mp3', // dropped in the wrong folder
  'media/sounds/toc-toc.wav',
]);

test('11.1 the exact path is found, whatever the case', () => {
  assert.equal(findMedia(index, 'media/sounds/toc-toc.wav', 'sound'), 'media/sounds/toc-toc.wav');
  assert.equal(findMedia(index, 'media/images/s01-maison.jpg', 'image'), 'media/images/S01-Maison.JPG');
});

test('11.2 the same name with another extension works: helicoptere.wav for helicoptere.mp3', () => {
  assert.equal(findMedia(index, 'media/sounds/helicoptere.mp3', 'sound'), 'media/sounds/helicoptere.wav');
});

test('11.3 a file in another folder is still found, but never with the wrong kind', () => {
  assert.equal(findMedia(index, 'media/sounds/drone-lointain.mp3', 'sound'), 'media/images/drone-lointain.mp3');
  assert.equal(findMedia(index, 'media/images/helicoptere.jpg', 'image'), null);
  assert.equal(findMedia(index, 'media/sounds/absent.mp3', 'sound'), null);
});

test('the missing-files list groups each file with every scene and cue that uses it', () => {
  const show = normalizeShow({
    title: 'Test',
    scenes: [
      { label: '1', name: 'Un', image: 'media/images/fond.jpg', cues: [{ note: 'toc', actions: [{ type: 'sound', file: 'media/sounds/toc-toc.wav' }] }] },
      { label: '2', name: 'Deux', image: null, cues: [
        { note: 'a', actions: [{ type: 'sound', file: 'media/sounds/absent.mp3' }] },
        { note: 'b', actions: [{ type: 'sound', file: 'media/sounds/absent.mp3' }, { type: 'image', file: 'media/images/fond.jpg' }] },
      ] },
    ],
  });
  const list = listMissing(show, index);
  assert.deepEqual(list.map((m) => [m.kind, m.file, m.uses.length]), [
    ['image', 'media/images/fond.jpg', 2],
    ['sound', 'media/sounds/absent.mp3', 2],
  ]);
  const text = formatMissing(list, show, new Date(2026, 11, 6, 18, 5), FR);
  assert.match(text, /IMAGES \(1\)/);
  assert.match(text, /absent\.mp3/);
  assert.match(text, /scène 2 · Deux — cue 2 « b »/);
  assert.match(formatMissing([], show, new Date(), FR), /Aucun fichier manquant/);
});

test('show.json: missing fields get their defaults, unknown fields are kept, ids are unique', () => {
  const show = normalizeShow({
    custom: 42,
    scenes: [
      { id: 'x', label: '1', cues: [{ id: 'c', actions: [{ id: 'a', type: 'sound', file: 'media\\sounds\\a.wav', volume: 7, extra: 'kept' }] }] },
      { id: 'x', cues: [{ id: 'c', actions: [{ type: 'video', file: 'v.mp4', onEnd: 'nope' }, { type: 'stopKept' }] }] },
    ],
  });
  assert.equal(show.custom, 42);
  assert.equal(show.settings.stopFadeSec, 1);
  assert.equal(show.settings.imageFit, 'contain');
  const [a] = show.scenes[0].cues[0].actions;
  assert.deepEqual([a.volume, a.delaySec, a.loop, a.keep, a.file, a.extra], [1, 0, false, false, 'media/sounds/a.wav', 'kept']);
  const [v, k] = show.scenes[1].cues[0].actions;
  assert.equal(v.onEnd, 'scene');
  assert.equal(k.target, 'all');
  assert.equal(k.fadeSec, undefined, 'stopKept falls back to settings.stopFadeSec');
  assert.notEqual(show.scenes[1].id, 'x');
  assert.notEqual(show.scenes[1].cues[0].id, 'c');
});

test('the seeded show (show/show.json) is valid: known action types, unique ids, a top for every cue', () => {
  const file = path.resolve(__dirname, '..', '..', 'show', 'show.json');
  if (!fs.existsSync(file)) return;
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const ids = new Set();
  for (const scene of raw.scenes) {
    for (const obj of [scene, ...scene.cues, ...scene.cues.flatMap((c) => c.actions)]) {
      assert.ok(!ids.has(obj.id), `duplicate id ${obj.id}`);
      ids.add(obj.id);
    }
    for (const cue of scene.cues) {
      assert.ok(cue.trigger, `scene ${scene.label}: cue "${cue.note}" has no top`);
      for (const a of cue.actions) assert.ok(['sound', 'image', 'video', 'stopKept', 'fadeToBlack'].includes(a.type), a.type);
    }
  }
});
