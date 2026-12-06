#!/usr/bin/env node
'use strict';
/*
 * Generates app/demo/show/: a 3-scene demo that exercises every engine rule
 * (kept sound, kept image, stopKept, fadeToBlack, empty cue, 5 s delay,
 * auto-started cue 1, continue, video, missing file). Never touches the real show/.
 *   node scripts/make-demo-show.js [--if-missing]
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', 'demo', 'show');
if (process.argv.includes('--if-missing') && fs.existsSync(path.join(ROOT, 'show.json'))) process.exit(0);

fs.rmSync(ROOT, { recursive: true, force: true });
for (const d of ['images', 'sounds', 'videos']) fs.mkdirSync(path.join(ROOT, 'media', d), { recursive: true });

// ---- images: big text on a coloured background ---------------------------------
function svg(file, bg, big, small) {
  const text = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <rect width="1920" height="1080" fill="${bg}"/>
  <text x="960" y="560" font-family="Segoe UI, Arial, sans-serif" font-size="360" font-weight="700" fill="#ffffff" fill-opacity="0.92" text-anchor="middle">${text(big)}</text>
  <text x="960" y="760" font-family="Segoe UI, Arial, sans-serif" font-size="80" fill="#ffffff" fill-opacity="0.8" text-anchor="middle">${text(small)}</text>
</svg>
`;
  fs.writeFileSync(path.join(ROOT, 'media', 'images', file), body);
}

svg('s1-fond.svg', '#1d3557', '1', 'Sons et délais');
svg('s1-photo.svg', '#6a4c93', 'PHOTO', 'image de cue (non gardée)');
svg('s1-delai.svg', '#b5651d', '+5 s', 'arrivée après 5 secondes');
svg('s2-fond.svg', '#2a6f62', '2', 'Images et vidéo');
svg('s2-gardee.svg', '#c0503a', 'GARDÉE', 'image gardée pendant les cues suivants');
svg('s2-remplace.svg', '#3a6ea5', 'REMPLACÉE', 'une nouvelle image remplace l’image gardée');
svg('s3-lumiere.svg', '#33475b', 'LUMIÈRE', 'fondu lent de 4 s, gardée');
svg('titre.svg', '#141414', 'FIN', 'saluts');

// ---- sounds: 16-bit mono PCM WAV -----------------------------------------------
function wav(file, samples) {
  const rate = 44100;
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(ROOT, 'media', 'sounds', file), Buffer.concat([h, data]));
}

// A tone; loopable tones use whole cycles and no fade so the loop is seamless.
function tone(seconds, freqs, { gain = 0.3, fade = 0.02 } = {}) {
  const rate = 44100;
  const n = Math.round(seconds * rate);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = 0;
    for (const f of freqs) v += Math.sin(2 * Math.PI * f * t);
    const env = fade > 0 ? Math.min(1, t / fade, (seconds - t) / fade) : 1;
    out[i] = (v / freqs.length) * gain * env;
  }
  return out;
}
const melody = (notes, noteSec) => notes.flatMap((f) => tone(noteSec, [f, f * 2], { gain: 0.25, fade: 0.05 }));

wav('bourdon.wav', tone(2, [110, 165], { gain: 0.3, fade: 0 }));
wav('bip.wav', tone(0.25, [880]));
wav('bip-aigu.wav', tone(0.4, [1320]));
wav('porte.wav', tone(0.6, [90, 140], { gain: 0.6, fade: 0.01 }));
wav('musique.wav', melody([262, 330, 392, 523, 392, 330, 294, 349, 440, 587, 440, 349], 0.5));

// ---- video: 5 s test pattern with a tone, only if ffmpeg is installed -----------
let hasVideo = false;
const ff = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
if (ff.status === 0) {
  const r = spawnSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440',
      '-t', '5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', path.join(ROOT, 'media', 'videos', 'demo.mp4')],
    { stdio: 'inherit' }
  );
  hasVideo = r.status === 0;
}

// ---- the show ---------------------------------------------------------------------
const S = (file) => `media/sounds/${file}`;
const I = (file) => `media/images/${file}`;
const show = {
  version: 1,
  title: 'Démo — Régie',
  settings: { stopFadeSec: 1, imageFit: 'contain', masterVolume: 0.6, audioOutputDeviceId: 'default', outputDisplayId: null },
  scenes: [
    {
      id: 'demo-1',
      label: '1',
      name: 'Sons et délais',
      image: I('s1-fond.svg'),
      cues: [
        { id: 'd1-1', note: 'bourdon gardé', trigger: 'Un bourdon en boucle, gardé : il survit aux cues suivants', actions: [
          { id: 'd1-1a', type: 'sound', file: S('bourdon.wav'), loop: true, keep: true, volume: 0.5, fadeInSec: 1 }] },
        { id: 'd1-2', note: 'bip', trigger: 'Un bip : le bourdon continue', actions: [
          { id: 'd1-2a', type: 'sound', file: S('bip.wav') }] },
        { id: 'd1-3', note: 'photo', trigger: 'Une image de cue par-dessus l’image de scène', actions: [
          { id: 'd1-3a', type: 'image', file: I('s1-photo.svg'), fadeInSec: 1 }] },
        { id: 'd1-4', note: 'délai 5 s', trigger: 'La photo part ; 5 s plus tard : bip + image', actions: [
          { id: 'd1-4a', type: 'sound', file: S('bip-aigu.wav'), delaySec: 5 },
          { id: 'd1-4b', type: 'image', file: I('s1-delai.svg'), delaySec: 5, fadeInSec: 0.5 }] },
        { id: 'd1-5', note: 'vide', trigger: 'Cue vide : efface ce qui n’est pas gardé', actions: [] },
        { id: 'd1-6', note: 'fin', trigger: 'Arrête les éléments gardés + fondu au noir', actions: [
          { id: 'd1-6a', type: 'stopKept', target: 'all', fadeSec: 2 },
          { id: 'd1-6b', type: 'fadeToBlack', fadeSec: 2 }] },
      ],
    },
    {
      id: 'demo-2',
      label: '2',
      name: 'Images et vidéo',
      image: I('s2-fond.svg'),
      autoStartFirstCue: true,
      cues: [
        { id: 'd2-1', note: 'image gardée', trigger: 'Ouverture de la scène (Auto)', actions: [
          { id: 'd2-1a', type: 'image', file: I('s2-gardee.svg'), fadeInSec: 1, keep: true }] },
        { id: 'd2-2', note: 'porte', trigger: 'Un son : l’image gardée reste', actions: [
          { id: 'd2-2a', type: 'sound', file: S('porte.wav') }] },
        hasVideo
          ? { id: 'd2-3', note: 'vidéo', trigger: 'Vidéo de 5 s, puis retour à l’image de scène', actions: [
              { id: 'd2-3a', type: 'video', file: 'media/videos/demo.mp4', fadeInSec: 0.5, volume: 0.5, onEnd: 'scene' }] }
          : { id: 'd2-3', note: 'image', trigger: 'Une nouvelle image remplace l’image gardée', actions: [
              { id: 'd2-3a', type: 'image', file: I('s2-remplace.svg'), fadeInSec: 1 }] },
        { id: 'd2-4', note: 'musique gardée', trigger: 'Musique gardée : elle continuera dans la scène 3', actions: [
          { id: 'd2-4a', type: 'sound', file: S('musique.wav'), loop: true, keep: true, volume: 0.5, fadeInSec: 2 }] },
        { id: 'd2-5', note: 'noir', trigger: 'Fondu au noir (la musique continue)', actions: [
          { id: 'd2-5a', type: 'fadeToBlack', fadeSec: 2 }] },
      ],
    },
    {
      id: 'demo-3',
      label: '3',
      name: 'Continuer + fichier absent',
      image: null,
      letKeptContinue: true,
      cues: [
        { id: 'd3-1', note: 'lumière lente', trigger: 'La musique de la scène 2 continue ; image en 4 s', actions: [
          { id: 'd3-1a', type: 'image', file: I('s3-lumiere.svg'), fadeInSec: 4, keep: true }] },
        { id: 'd3-2', note: 'fichier absent', trigger: 'Ce son n’existe pas : ⚠ et message, rien ne plante', actions: [
          { id: 'd3-2a', type: 'sound', file: S('absent.mp3') }] },
        { id: 'd3-3', note: 'fin', trigger: 'Tout ce qui est gardé s’arrête en 3 s, noir', actions: [
          { id: 'd3-3a', type: 'stopKept', target: 'all', fadeSec: 3 },
          { id: 'd3-3b', type: 'fadeToBlack', fadeSec: 3 }] },
        { id: 'd3-4', note: 'saluts', trigger: 'Image de fin', actions: [
          { id: 'd3-4a', type: 'image', file: I('titre.svg'), fadeInSec: 2 }] },
      ],
    },
  ],
};
fs.writeFileSync(path.join(ROOT, 'show.json'), `${JSON.stringify(show, null, 2)}\n`);
console.log(`demo show written to ${ROOT}${hasVideo ? ' (with video)' : ' (no ffmpeg: no video)'}`);
