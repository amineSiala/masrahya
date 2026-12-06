'use strict';
/*
 * Dev only: `electron . --show=demo/show --smoke --check=<dir>`
 * Plays a scripted run of the demo show and saves screenshots of both windows,
 * so the Régie and the Projecteur can be reviewed without watching the screen.
 */
const fsp = require('fs/promises');
const path = require('path');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runDevCheck({ engine, store, regie, output, dir, log }) {
  await fsp.mkdir(dir, { recursive: true });
  const shot = async (name) => {
    for (const [win, tag] of [[regie, 'regie'], [output, 'projecteur']]) {
      try {
        const image = await win.webContents.capturePage();
        await fsp.writeFile(path.join(dir, `${name}-${tag}.png`), image.toPNG());
      } catch (err) {
        log.warn(`check: shot ${name}-${tag} failed: ${err.message}`);
      }
    }
  };
  const fire = (scene, n) => engine.fireCue(scene.id, scene.cues[n - 1].id);

  // Any other show (the real one): open every scene and fire every cue once.
  if (!store.show.scenes.some((s) => s.id === 'demo-1')) {
    await sleep(800);
    await shot('00-accueil');
    for (const scene of store.show.scenes) {
      engine.openScene(scene.id);
      await sleep(700);
      for (let n = 1; n <= scene.cues.length; n++) {
        fire(scene, n);
        await sleep(120);
      }
      await sleep(600);
      await shot(`scene-${scene.label.replace(/[^\w.-]+/g, '_')}`);
    }
    engine.stopAll();
    return;
  }

  const [s1, s2, s3] = store.show.scenes;

  await sleep(800);
  await shot('01-accueil');
  engine.openScene(s1.id);
  await sleep(2600);
  await shot('02-scene1');
  fire(s1, 1);
  await sleep(1200);
  fire(s1, 3);
  await sleep(1600);
  await shot('03-bourdon-photo');
  fire(s1, 4);
  await sleep(2000);
  await shot('04-decompte');
  await sleep(3600);
  await shot('05-apres-delai');
  engine.openScene(s2.id);
  await sleep(2600);
  await shot('06-scene2-auto');
  fire(s2, 3);
  await sleep(2000);
  await shot('07-video');
  engine.toggleNoir();
  await sleep(900);
  await shot('08-noir');
  engine.toggleNoir();
  await sleep(1200);
  fire(s2, 4);
  await sleep(1500);
  engine.openScene(s3.id);
  await sleep(1500);
  fire(s3, 2);
  await sleep(900);
  await shot('09-scene3-fichier-absent');
  engine.stopAll();
  await sleep(1600);
  await shot('10-stop');
}

module.exports = { runDevCheck };
