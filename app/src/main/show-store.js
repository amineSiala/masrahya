'use strict';
/*
 * show/show.json: load, validate, fill defaults (unknown fields are kept),
 * atomic save (write .tmp then rename) and timestamped backups.
 * The file must never be lost: a corrupt show.json is copied aside, then the
 * newest readable backup is loaded instead.
 */
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const SETTINGS_DEFAULTS = {
  stopFadeSec: 1,
  imageFit: 'contain',
  masterVolume: 1,
  audioOutputDeviceId: 'default',
  outputDisplayId: null,
};

// stopKept.fadeSec has no stored default on purpose: when absent, the engine
// uses settings.stopFadeSec, so changing that setting also changes these stops.
const ACTION_DEFAULTS = {
  sound: { file: '', delaySec: 0, volume: 1, fadeInSec: 0, loop: false, keep: false },
  image: { file: '', delaySec: 0, fadeInSec: 0.5, keep: false },
  video: { file: '', delaySec: 0, fadeInSec: 0.5, volume: 1, loop: false, keep: false, onEnd: 'scene' },
  stopKept: { delaySec: 0, target: 'all' },
  fadeToBlack: { delaySec: 0, fadeSec: 2 },
};

const BACKUP_EVERY_MS = 60 * 1000;
const BACKUPS_KEPT = 30;
const BACKUP_RE = /^show-\d{8}-\d{6}\.json$/;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const randomId = (prefix) => `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// Fill a missing or ill-typed field with its default; leave everything else as is.
function fill(obj, defaults) {
  for (const [key, def] of Object.entries(defaults)) {
    const v = obj[key];
    if (def === null) {
      if (v === undefined) obj[key] = null;
    } else if (typeof v !== typeof def || (typeof v === 'number' && !Number.isFinite(v))) {
      obj[key] = def;
    }
  }
  return obj;
}

const clampNum = (v, min, max) => Math.min(max, Math.max(min, v));

function normalizeAction(a) {
  const defaults = ACTION_DEFAULTS[a.type];
  if (!defaults) return a; // unknown type: kept untouched, ignored by the engine
  fill(a, defaults);
  if ('delaySec' in a) a.delaySec = clampNum(a.delaySec, 0, 3600);
  if ('volume' in a) a.volume = clampNum(a.volume, 0, 1);
  if ('fadeInSec' in a) a.fadeInSec = clampNum(a.fadeInSec, 0, 600);
  if (a.fadeSec !== undefined) a.fadeSec = typeof a.fadeSec === 'number' && Number.isFinite(a.fadeSec) ? clampNum(a.fadeSec, 0, 600) : undefined;
  if (a.type === 'video' && !['scene', 'freeze', 'black'].includes(a.onEnd)) a.onEnd = 'scene';
  if (a.file !== undefined) a.file = String(a.file).replace(/\\/g, '/');
  return a;
}

function normalizeShow(raw) {
  const show = isObj(raw) ? raw : {};
  if (typeof show.version !== 'number') show.version = 1;
  if (typeof show.title !== 'string') show.title = 'La Paix de Bibi';
  show.settings = fill(isObj(show.settings) ? show.settings : {}, SETTINGS_DEFAULTS);
  show.settings.stopFadeSec = clampNum(show.settings.stopFadeSec, 0, 30);
  show.settings.masterVolume = clampNum(show.settings.masterVolume, 0, 1);
  if (!['contain', 'cover'].includes(show.settings.imageFit)) show.settings.imageFit = 'contain';

  const seen = new Set();
  const uniqueId = (v, prefix) => {
    const id = typeof v === 'string' && v && !seen.has(v) ? v : randomId(prefix);
    seen.add(id);
    return id;
  };

  show.scenes = (Array.isArray(show.scenes) ? show.scenes : []).filter(isObj);
  for (const scene of show.scenes) {
    scene.id = uniqueId(scene.id, 'sc');
    fill(scene, { label: '', name: '', autoStartFirstCue: false, letKeptContinue: false });
    if (typeof scene.image !== 'string' || !scene.image) scene.image = null;
    else scene.image = scene.image.replace(/\\/g, '/');
    scene.cues = (Array.isArray(scene.cues) ? scene.cues : []).filter(isObj);
    for (const cue of scene.cues) {
      cue.id = uniqueId(cue.id, 'cu');
      fill(cue, { note: '', trigger: '' });
      cue.actions = (Array.isArray(cue.actions) ? cue.actions : []).filter(isObj);
      for (const action of cue.actions) {
        action.id = uniqueId(action.id, 'ac');
        normalizeAction(action);
      }
    }
  }
  return show;
}

async function writeAtomic(target, text) {
  const tmp = `${target}.tmp`;
  await fsp.writeFile(tmp, text, 'utf8');
  for (let attempt = 0; ; attempt++) {
    try {
      await fsp.rename(tmp, target);
      return;
    } catch (err) {
      // Windows: an antivirus or an editor can hold the file for a moment
      if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err;
      await sleep(100 * (attempt + 1));
    }
  }
}

function createStore(showDir, log, FR) {
  const file = path.join(showDir, 'show.json');
  const backupDir = path.join(showDir, 'backups');
  let show = normalizeShow({});
  let saveTimer = null;
  let chain = Promise.resolve();
  let lastBackupAt = 0;

  async function backups() {
    try {
      return (await fsp.readdir(backupDir)).filter((f) => BACKUP_RE.test(f)).sort();
    } catch (_) {
      return [];
    }
  }

  async function loadNewestBackup() {
    for (const name of (await backups()).reverse()) {
      try {
        return { name, data: JSON.parse(stripBom(await fsp.readFile(path.join(backupDir, name), 'utf8'))) };
      } catch (_) {
        // try an older one
      }
    }
    return null;
  }

  // Returns a French notice for the Régie when something was off, else null.
  async function load() {
    await fsp.mkdir(showDir, { recursive: true });
    let text;
    try {
      text = await fsp.readFile(file, 'utf8');
    } catch (err) {
      if (err.code !== 'ENOENT') log.error(`read show.json: ${err.message}`);
      show = normalizeShow({});
      log.warn('show.json not found: empty show');
      return FR.showCreated;
    }
    try {
      show = normalizeShow(JSON.parse(stripBom(text)));
      log.info(`show.json loaded: ${show.scenes.length} scenes`);
      return null;
    } catch (err) {
      log.error(`show.json unreadable: ${err.message}`);
      await fsp.copyFile(file, path.join(showDir, `show.corrompu-${stamp()}.json`)).catch(() => {});
      const b = await loadNewestBackup();
      if (b) {
        show = normalizeShow(b.data);
        log.warn(`loaded backup ${b.name}`);
        return FR.showFromBackup(b.name);
      }
      show = normalizeShow({});
      return FR.showUnreadable;
    }
  }

  async function backupIfDue() {
    const now = Date.now();
    if (now - lastBackupAt < BACKUP_EVERY_MS) return;
    lastBackupAt = now;
    await fsp.mkdir(backupDir, { recursive: true });
    await fsp.copyFile(file, path.join(backupDir, `show-${stamp()}.json`));
    const all = await backups();
    for (const old of all.slice(0, Math.max(0, all.length - BACKUPS_KEPT))) {
      await fsp.unlink(path.join(backupDir, old)).catch(() => {});
    }
  }

  // Saves are queued one after the other: two writes never overlap.
  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    chain = chain
      .then(async () => {
        await writeAtomic(file, `${JSON.stringify(show, null, 2)}\n`);
        await backupIfDue();
      })
      .catch((err) => {
        log.error(`save show.json: ${err.message}`);
        throw err;
      });
    const result = chain;
    chain = chain.catch(() => {});
    return result;
  }

  function scheduleSave(onError) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveNow().catch(() => onError && onError());
    }, 500);
  }

  async function flush() {
    if (saveTimer) await saveNow().catch(() => {});
    await chain;
  }

  return {
    dir: showDir,
    get show() {
      return show;
    },
    load,
    saveNow,
    scheduleSave,
    flush,
  };
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

module.exports = { createStore, normalizeShow, SETTINGS_DEFAULTS, ACTION_DEFAULTS, stamp };
