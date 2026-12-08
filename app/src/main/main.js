'use strict';
/*
 * Main process: owns the show, the cue engine and both windows.
 *   Régie (operator UI, laptop screen)  ⇄  main (engine)  ⇄  Projecteur (dumb renderer)
 */
const { app, BrowserWindow, ipcMain, screen, powerSaveBlocker, Menu } = require('electron');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { pathToFileURL } = require('url');

const FR = require('../shared/fr');
const { createEngine } = require('./engine');
const { createStore } = require('./show-store');
const media = require('./media-files');
const { createLogger } = require('./logger');

// ---- command line and switches (must run before app is ready) ---------------
const argv = process.argv.slice(1);
const argValue = (name) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};
const SMOKE = argv.includes('--smoke');
const DEV = !app.isPackaged;

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Keep painting the Projecteur even when the Régie covers it (single-screen test, preview)
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
if (argv.includes('--no-gpu')) app.disableHardwareAcceleration(); // emergency switch for bad GPU drivers
if (SMOKE) app.setPath('userData', path.join(app.getPath('temp'), 'masrahiya-regie-smoke'));

const log = createLogger();
process.on('uncaughtException', (err) => log.error(`uncaughtException: ${(err && err.stack) || err}`));
process.on('unhandledRejection', (err) => log.error(`unhandledRejection: ${(err && err.stack) || err}`));

function resolveShowDir() {
  const fromArg = argValue('show');
  if (fromArg) return path.resolve(process.cwd(), fromArg);
  if (process.env.PORTABLE_EXECUTABLE_DIR) return path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'show');
  return path.resolve(app.getAppPath(), '..', 'show');
}

const PRELOAD = path.join(__dirname, '..', 'preload', 'preload.js');
const TEST_SIZE = { width: 960, height: 540 };

let store = null;
let engine = null;
let regie = null;
let output = null;
let quitting = false;
let dirty = true;
let regieReady = false;
let outputReady = false;
let regieUnresponsive = false;
let outputInfo = { mode: 'none', label: '', displayId: null };
let mediaIndex = media.buildIndex([]);
const urlCache = new Map();
let missingSig = null;
let missingCount = 0;
const smoke = { started: 0 };

// ---- startup --------------------------------------------------------------------

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!regie || regie.isDestroyed()) return;
    if (regie.isMinimized()) regie.restore();
    regie.show();
    regie.focus();
  });
  app.whenReady().then(start).catch((err) => {
    log.error(`startup failed: ${(err && err.stack) || err}`);
    if (SMOKE) finish(1, `startup failed: ${err && err.message}`);
  });
}

async function start() {
  Menu.setApplicationMenu(null);
  const showDir = resolveShowDir();
  await log.setDir(path.join(showDir, 'logs'));
  log.info(`--- start: electron ${process.versions.electron}, show folder ${showDir}${SMOKE ? ' (smoke)' : ''}`);

  store = createStore(showDir, log, FR);
  const notice = await store.load();
  for (const d of ['images', 'sounds', 'videos']) await fsp.mkdir(path.join(showDir, 'media', d), { recursive: true }).catch(() => {});
  await rescanMedia();

  engine = createEngine({ clock: realClock, out: sendToOutput, resolve: resolveMedia, emit: onEngineEvent });
  engine.setShow(store.show);

  powerSaveBlocker.start('prevent-display-sleep');
  wireIpc();
  createOutputWindow();
  createRegieWindow();
  watchDisplays();
  watchShowFolder(showDir);
  setInterval(tick, 100);
  setInterval(capturePreview, PREVIEW_MS);

  await writeMissingList(true);
  if (notice) setTimeout(() => toast('warn', notice), 1500);
  if (SMOKE) runSmoke();
}

const realClock = {
  now: () => performance.now(), // monotonic: a system clock change never shifts a countdown
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h),
};

// ---- media files -------------------------------------------------------------------

function resolveMedia(rel, kind) {
  const key = `${kind}|${rel}`;
  if (urlCache.has(key)) return urlCache.get(key);
  const found = media.findMedia(mediaIndex, rel, kind);
  const url = found ? pathToFileURL(path.join(store.dir, found)).href : null;
  urlCache.set(key, url);
  return url;
}

async function rescanMedia() {
  try {
    const files = await media.scanShowDir(store.dir);
    const index = media.buildIndex(files);
    if (index.signature === mediaIndex.signature) return false;
    mediaIndex = index;
    urlCache.clear();
    if (engine) {
      engine.mediaChanged();
      await writeMissingList(false);
    }
    dirty = true;
    return true;
  } catch (err) {
    log.error(`media scan: ${err.message}`);
    return false;
  }
}

async function writeMissingList(force) {
  try {
    const list = media.listMissing(store.show, mediaIndex);
    missingCount = list.length;
    const sig = JSON.stringify(list.map((m) => [m.kind, m.file, m.uses.length]));
    if (!force && sig === missingSig) return;
    missingSig = sig;
    const text = media.formatMissing(list, store.show, new Date(), FR);
    await fsp.writeFile(path.join(store.dir, 'fichiers-manquants.txt'), text, 'utf8');
    dirty = true;
  } catch (err) {
    log.error(`fichiers-manquants.txt: ${err.message}`);
  }
}

// New files dropped into show/ are picked up without restarting.
function watchShowFolder(showDir) {
  let timer = null;
  try {
    const watcher = fs.watch(showDir, { recursive: true }, (_event, name) => {
      const n = String(name || '').replace(/\\/g, '/').toLowerCase();
      if (/^(backups|logs)\//.test(n) || /\.(json|tmp|txt|log)$/.test(n)) return; // our own writes
      clearTimeout(timer);
      timer = setTimeout(rescanMedia, 700);
    });
    watcher.on('error', (err) => log.warn(`folder watch stopped: ${err.message}`));
  } catch (err) {
    log.warn(`folder watch unavailable: ${err.message}`);
  }
}

// ---- engine wiring -------------------------------------------------------------------

function sendToOutput(cmd, payload) {
  if (output && !output.isDestroyed()) output.webContents.send('out', { cmd, payload });
}

function onEngineEvent(ev) {
  if (ev.type === 'state') {
    dirty = true;
    return;
  }
  const where = FR.where(ev.sceneLabel, ev.cueNumber);
  if (ev.type === 'missing') {
    log.warn(`missing file ${ev.file} (${where})`);
    toast('warn', FR.missingFile(path.basename(ev.file || ''), where));
  } else if (ev.type === 'mediaError') {
    log.error(`media error ${ev.file} (${where}): ${ev.message}`);
    toast('error', FR.mediaError(ev.file, where));
  } else if (ev.type === 'error') {
    log.error(`engine: ${ev.message}`);
  }
}

const recentToasts = new Map();
function toast(level, text) {
  const now = Date.now();
  if (now - (recentToasts.get(text) || 0) < 3000) return; // same message twice in a row
  recentToasts.set(text, now);
  if (regie && !regie.isDestroyed()) regie.webContents.send('toast', { level, text });
}

function tick() {
  if (!engine || !regieReady) return;
  if (dirty || engine.hasActivity()) {
    dirty = false;
    pushState();
  }
}

// ---- live preview: a small JPEG of the Projecteur, about 4×/s, while the Régie is visible ----

const PREVIEW_MS = 250;
const PREVIEW_WIDTH = 384;
const preview = { busySince: 0, failed: false };

function capturePreview() {
  if (!regieReady || !outputReady) return;
  if (!regie || regie.isDestroyed() || !regie.isVisible() || regie.isMinimized()) return;
  if (!output || output.isDestroyed()) return;
  const now = Date.now();
  if (preview.busySince && now - preview.busySince < 2000) return; // a capture that never answers is given up after 2 s
  preview.busySince = now;
  const done = (payload) => {
    if (preview.busySince !== now) return; // given up: a newer capture is running
    preview.busySince = 0;
    if (!payload.url && preview.failed) return; // tell the Régie once, not 4×/s
    preview.failed = !payload.url;
    if (regie && !regie.isDestroyed()) regie.webContents.send('preview', payload);
  };
  output.webContents
    .capturePage()
    .then((image) => {
      if (image.isEmpty()) return done({ url: null });
      const small = image.getSize().width > PREVIEW_WIDTH ? image.resize({ width: PREVIEW_WIDTH, quality: 'good' }) : image;
      done({ url: `data:image/jpeg;base64,${small.toJPEG(60).toString('base64')}` });
    })
    .catch((err) => {
      if (!preview.failed) log.warn(`preview capture: ${err.message}`);
      done({ url: null });
    });
}

function pushState() {
  if (!regie || regie.isDestroyed()) return;
  try {
    const state = engine.getState();
    state.title = store.show.title;
    state.output = outputInfo;
    state.missingCount = missingCount;
    regie.webContents.send('state', state);
  } catch (err) {
    log.error(`state: ${err.stack}`);
  }
}

// ---- IPC -------------------------------------------------------------------------------

function wireIpc() {
  const from = (getWin) => (e) => {
    const w = getWin();
    return !!w && !w.isDestroyed() && e.sender === w.webContents;
  };
  const isRegie = from(() => regie);
  const isOutput = from(() => output);
  const on = (channel, guard, fn) =>
    ipcMain.on(channel, (e, payload) => {
      if (!guard(e)) return;
      try {
        const r = fn(payload || {});
        if (r && typeof r.catch === 'function') r.catch((err) => log.error(`ipc ${channel}: ${err.stack}`));
      } catch (err) {
        log.error(`ipc ${channel}: ${err.stack}`);
      }
    });
  const anyWindow = (e) => isRegie(e) || isOutput(e);

  // Régie → main
  on('regie:ready', isRegie, () => {
    regieReady = true;
    dirty = true;
    pushState();
  });
  on('openScene', isRegie, async (p) => {
    await rescanMedia();
    engine.openScene(p.sceneId);
  });
  on('fireCue', isRegie, (p) => engine.fireCue(p.sceneId, p.cueId));
  on('lancer', isRegie, () => engine.lancer());
  on('nextScene', isRegie, () => engine.nextScene());
  on('stopAll', isRegie, () => engine.stopAll());
  on('toggleNoir', isRegie, () => engine.toggleNoir());
  on('stopItem', isRegie, (p) => engine.stopItem(p.id));
  on('setMasterVolume', isRegie, (p) => {
    engine.setMasterVolume(p.value);
    store.scheduleSave(() => toast('error', FR.saveFailed));
  });
  on('output:reposition', isRegie, () => placeOutput(true));
  on('quit:confirm', isRegie, () => {
    quitting = true;
    app.quit();
  });

  // Projecteur → main
  on('output:ready', isOutput, () => {
    outputReady = true;
    sendOutputSettings();
    engine.outputReset();
  });
  on('media:started', isOutput, (p) => {
    smoke.started++;
    engine.onMediaStarted(p.instanceId, p.durationSec);
  });
  on('media:ended', isOutput, (p) => engine.onMediaEnded(p.instanceId));
  on('media:error', isOutput, (p) => engine.onMediaError(p.instanceId, p.message));
  on('output:key', isOutput, (key) => {
    if (key === 'Escape') engine.stopAll();
  });

  on('log', anyWindow, (p) => {
    const level = ['info', 'warn', 'error'].includes(p.level) ? p.level : 'info';
    log[level](String(p.msg).slice(0, 2000));
  });
}

// ---- windows ------------------------------------------------------------------------------

const webPreferences = () => ({
  preload: PRELOAD,
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  backgroundThrottling: false,
  spellcheck: false,
});

function guardWebContents(wc, name) {
  wc.on('will-navigate', (e) => e.preventDefault()); // a file dropped on a window must not replace the page
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('render-process-gone', (_e, details) => {
    log.error(`${name} renderer gone: ${details.reason}`);
    if (name === 'output') outputReady = false;
    if (!quitting) setTimeout(() => !wc.isDestroyed() && wc.reload(), 500);
  });
  wc.on('console-message', (...args) => {
    // Electron passes either (event) with fields, or (event, level, message, ...)
    const e = args[0] || {};
    const level = e.level !== undefined ? e.level : args[1];
    const message = e.message !== undefined ? e.message : args[2];
    if (level === 'error' || level === 3) log.error(`${name} console: ${message}`);
  });
  wc.on('before-input-event', (e, input) => {
    if (DEV && input.type === 'keyDown' && input.key === 'F12') {
      wc.toggleDevTools();
      e.preventDefault();
    }
  });
}

function createRegieWindow() {
  const wa = screen.getPrimaryDisplay().workArea;
  regie = new BrowserWindow({
    x: wa.x,
    y: wa.y,
    width: Math.min(1400, wa.width),
    height: Math.min(900, wa.height),
    minWidth: 900,
    minHeight: 600,
    show: false,
    backgroundColor: '#0e0e10',
    title: FR.appTitle,
    autoHideMenuBar: true,
    webPreferences: webPreferences(),
  });
  guardWebContents(regie.webContents, 'regie');
  regie.webContents.on('unresponsive', () => (regieUnresponsive = true));
  regie.webContents.on('responsive', () => (regieUnresponsive = false));
  regie.once('ready-to-show', () => {
    regie.maximize();
    regie.show();
    regie.focus();
  });
  regie.on('close', (e) => {
    if (quitting || SMOKE || regieUnresponsive) return;
    e.preventDefault();
    regie.webContents.send('quit:ask'); // asked inside the Régie: no native dialog
  });
  regie.on('closed', () => {
    regie = null;
    if (!quitting) {
      quitting = true;
      app.quit();
    }
  });
  regie.loadFile(path.join(__dirname, '..', 'operator', 'index.html'));
}

function createOutputWindow() {
  output = new BrowserWindow({
    ...TEST_SIZE,
    show: false,
    frame: false,
    backgroundColor: '#000000', // never a white flash
    title: FR.projectorTitle,
    minimizable: false,
    maximizable: false,
    fullscreenable: true,
    hasShadow: false,
    autoHideMenuBar: true,
    webPreferences: webPreferences(),
  });
  guardWebContents(output.webContents, 'output');
  output.once('ready-to-show', () => placeOutput(false));
  output.on('close', (e) => {
    if (!quitting) e.preventDefault(); // the operator cannot close the Projecteur
  });
  // A stray click on the projector screen must not steal the keyboard from the Régie
  output.on('focus', () => {
    if (outputInfo.mode === 'projector' && regie && !regie.isDestroyed()) regie.focus();
  });
  output.on('minimize', () => output.restore());
  output.webContents.on('zoom-changed', () => output.webContents.setZoomLevel(0));
  output.loadFile(path.join(__dirname, '..', 'output', 'index.html'));
}

// ---- projector placement -------------------------------------------------------------------

function pickDisplay() {
  const primary = screen.getPrimaryDisplay();
  const others = screen.getAllDisplays().filter((d) => d.id !== primary.id);
  const wanted = store.show.settings.outputDisplayId;
  return others.find((d) => wanted != null && String(d.id) === String(wanted)) || others[0] || null;
}

const sameBounds = (a, b) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

function placeOutput(manual) {
  if (!output || output.isDestroyed()) return;
  try {
    const d = pickDisplay();
    if (d) {
      // Already fullscreen on that display: touching it would flicker the projector
      if (!manual && outputInfo.mode === 'projector' && outputInfo.displayId === d.id && output.isFullScreen() && sameBounds(output.getBounds(), d.bounds)) {
        return;
      }
      if (output.isFullScreen()) output.setFullScreen(false);
      output.setBounds(d.bounds);
      if (!output.isVisible()) output.showInactive();
      output.setFullScreen(true);
      // Above the taskbar even when the Régie has the focus
      output.setAlwaysOnTop(true, 'screen-saver');
      output.setSkipTaskbar(true);
      output.setTitle(FR.projectorTitle);
      outputInfo = { mode: 'projector', label: `${d.bounds.width}×${d.bounds.height}`, displayId: d.id };
      // Windows sometimes needs a second try after a display change
      setTimeout(() => {
        if (output && !output.isDestroyed() && outputInfo.displayId === d.id && !output.isFullScreen()) output.setFullScreen(true);
      }, 400);
    } else {
      output.setAlwaysOnTop(false);
      if (output.isFullScreen()) output.setFullScreen(false);
      const wa = screen.getPrimaryDisplay().workArea;
      output.setBounds({
        x: Math.round(wa.x + (wa.width - TEST_SIZE.width) / 2),
        y: Math.round(wa.y + (wa.height - TEST_SIZE.height) / 2),
        ...TEST_SIZE,
      });
      output.setSkipTaskbar(false);
      output.setTitle(FR.projectorTestTitle);
      if (!output.isVisible()) output.showInactive();
      outputInfo = { mode: 'test', label: '', displayId: null };
    }
    log.info(`projector: ${outputInfo.mode} ${outputInfo.label}${manual ? ' (manual)' : ''}`);
    sendOutputSettings();
    dirty = true;
  } catch (err) {
    log.error(`placeOutput: ${err.stack}`);
  }
}

function sendOutputSettings() {
  const s = store.show.settings;
  sendToOutput('settings', { imageFit: s.imageFit, audioOutputDeviceId: s.audioOutputDeviceId, mode: outputInfo.mode });
}

function watchDisplays() {
  let timer = null;
  const later = (ms, what) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const before = outputInfo.mode;
      placeOutput(false);
      if (what === 'added' && outputInfo.mode === 'projector' && before !== 'projector') toast('info', FR.displayAdded);
      if (what === 'removed' && before === 'projector' && outputInfo.mode !== 'projector') toast('warn', FR.displayRemoved);
    }, ms);
  };
  screen.on('display-added', () => later(1200, 'added'));
  screen.on('display-removed', () => later(300, 'removed')); // quickly: never cover the Régie
  screen.on('display-metrics-changed', () => later(800, 'metrics'));
}

// ---- smoke test (npm run smoke) --------------------------------------------------------------

function runSmoke() {
  const deadline = setTimeout(() => finish(1, 'timeout waiting for the windows'), 30000);
  const waitReady = setInterval(() => {
    if (!regieReady || !outputReady) return;
    clearInterval(waitReady);
    clearTimeout(deadline);
    const checkDir = argValue('check');
    if (checkDir) {
      // Dev: scripted run of the whole demo with screenshots
      const { runDevCheck } = require('./dev-check');
      runDevCheck({ engine, store, regie, output, log, dir: path.resolve(process.cwd(), checkDir) })
        .then(() => {
          const errors = log.errorCount();
          finish(errors ? 1 : 0, `${errors} error(s) logged`);
        })
        .catch((err) => finish(1, err.stack));
      return;
    }
    const scene = store.show.scenes[0];
    if (!scene || !scene.cues.length) return finish(1, 'the demo show has no scene 1 / cue 1');
    engine.openScene(scene.id);
    const fired = engine.fireCue(scene.id, scene.cues[0].id) || scene.autoStartFirstCue;
    const wantsMedia = scene.cues[0].actions.some((a) => a.type === 'sound' || a.type === 'video');
    setTimeout(() => {
      const errors = log.errorCount();
      if (!fired) return finish(1, 'cue 1 did not fire');
      if (errors > 0) return finish(1, `${errors} error(s) logged, see ${path.join(store.dir, 'logs')}`);
      if (wantsMedia && smoke.started === 0) return finish(1, 'the Projecteur never started playing cue 1');
      finish(0);
    }, 3000);
  }, 100);
}

async function finish(code, why) {
  console.log(code === 0 ? 'SMOKE OK' : `SMOKE FAIL: ${why}`);
  if (code !== 0) log.error(`smoke failed: ${why}`);
  quitting = true;
  await Promise.race([log.flush(), new Promise((r) => setTimeout(r, 1000))]);
  app.exit(code);
}

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => {
  quitting = true;
});
app.on('will-quit', () => {
  if (store) store.flush().catch(() => {});
});
