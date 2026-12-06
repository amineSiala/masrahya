'use strict';
/*
 * Finding media files by name (MASTER_PROMPT §4 rule 11).
 *
 * The show folder is scanned asynchronously into an in-memory index, so that
 * resolving a file during a cue is a synchronous map lookup (no disk access).
 * Lookup order: exact path (case-insensitive), then the same name with another
 * supported extension in the same folder, then anywhere in the show folder.
 */
const fsp = require('fs/promises');
const path = require('path');

const EXTS = {
  sound: ['mp3', 'wav', 'ogg', 'm4a'],
  image: ['jpg', 'jpeg', 'png', 'webp', 'svg'],
  video: ['mp4', 'webm'],
};
const RISKY_VIDEO_EXTS = ['mov', 'avi', 'mkv', 'wmv'];
const ALL_EXTS = new Set([...EXTS.sound, ...EXTS.image, ...EXTS.video, ...RISKY_VIDEO_EXTS]);
const SKIP_DIRS = new Set(['backups', 'logs', 'node_modules']);
const FILE_TYPES = ['sound', 'image', 'video'];

const norm = (p) => String(p || '').replace(/\\/g, '/').replace(/^\.\//, '');

function splitName(rel) {
  const p = norm(rel);
  const slash = p.lastIndexOf('/');
  const dir = slash >= 0 ? p.slice(0, slash) : '';
  const file = p.slice(slash + 1);
  const dot = file.lastIndexOf('.');
  return {
    dir,
    file,
    stem: dot > 0 ? file.slice(0, dot) : file,
    ext: dot > 0 ? file.slice(dot + 1).toLowerCase() : '',
  };
}

// All media files under the show folder, as relative paths with forward slashes.
async function scanShowDir(showDir, maxDepth = 4) {
  const found = [];
  async function walk(abs, rel, depth) {
    let entries;
    try {
      entries = await fsp.readdir(abs, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (depth < maxDepth && !SKIP_DIRS.has(e.name.toLowerCase())) await walk(path.join(abs, e.name), childRel, depth + 1);
      } else if (e.isFile() && ALL_EXTS.has(splitName(e.name).ext)) {
        found.push(childRel);
      }
    }
  }
  await walk(showDir, '', 0);
  return found.sort();
}

function buildIndex(relPaths) {
  const byPath = new Map();
  const byStem = new Map();
  for (const rel of relPaths) {
    const p = norm(rel);
    byPath.set(p.toLowerCase(), p);
    const key = splitName(p).stem.toLowerCase();
    if (!byStem.has(key)) byStem.set(key, []);
    byStem.get(key).push(p);
  }
  return { byPath, byStem, signature: relPaths.map(norm).join('|') };
}

// Returns the relative path of the file to play, or null when it is missing.
function findMedia(index, relPath, kind) {
  if (!index || !relPath) return null;
  const want = norm(relPath);
  const exact = index.byPath.get(want.toLowerCase());
  if (exact) return exact;
  const exts = EXTS[kind] || [];
  const { dir, stem } = splitName(want);
  const candidates = (index.byStem.get(stem.toLowerCase()) || []).filter((p) => exts.includes(splitName(p).ext));
  if (!candidates.length) return null;
  const sameDir = candidates.filter((p) => splitName(p).dir.toLowerCase() === dir.toLowerCase());
  const pool = sameDir.length ? sameDir : candidates;
  pool.sort((a, b) => exts.indexOf(splitName(a).ext) - exts.indexOf(splitName(b).ext) || a.localeCompare(b));
  return pool[0];
}

// Every missing file with the scenes and cues that use it, in show order.
function listMissing(show, index) {
  const byFile = new Map();
  const add = (kind, file, use) => {
    const key = `${kind}|${norm(file).toLowerCase()}`;
    if (!byFile.has(key)) byFile.set(key, { kind, file: norm(file), uses: [] });
    byFile.get(key).uses.push(use);
  };
  for (const scene of show.scenes || []) {
    if (scene.image && !findMedia(index, scene.image, 'image')) {
      add('image', scene.image, { sceneLabel: scene.label, sceneName: scene.name, cueNumber: null, cueNote: '' });
    }
    (scene.cues || []).forEach((cue, i) => {
      for (const a of cue.actions || []) {
        if (!FILE_TYPES.includes(a.type) || !a.file) continue;
        if (!findMedia(index, a.file, a.type)) {
          add(a.type, a.file, { sceneLabel: scene.label, sceneName: scene.name, cueNumber: i + 1, cueNote: cue.note || '' });
        }
      }
    });
  }
  return [...byFile.values()];
}

// The text of show/fichiers-manquants.txt (French, from fr.js).
function formatMissing(list, show, date, FR) {
  const T = FR.missingTxt;
  const lines = [T.title(show.title || ''), T.updated(date, list.length), ''];
  if (!list.length) {
    lines.push(T.none);
  } else {
    lines.push(...T.help, '');
    for (const kind of ['image', 'sound', 'video']) {
      const items = list.filter((m) => m.kind === kind);
      if (!items.length) continue;
      lines.push(`${T.groups[kind]} (${items.length})`);
      for (const m of items) {
        const { dir, file } = splitName(m.file);
        lines.push(`  ${file}    → show/${dir ? `${dir}/` : ''}`);
        for (const u of m.uses) {
          lines.push(`      · ${u.cueNumber ? T.cueUse(u.sceneLabel, u.sceneName, u.cueNumber, u.cueNote) : T.sceneImage(u.sceneLabel, u.sceneName)}`);
        }
      }
      lines.push('');
    }
  }
  // BOM + CRLF: opens cleanly in any Windows Notepad
  return `﻿${lines.join('\r\n')}\r\n`;
}

module.exports = { EXTS, RISKY_VIDEO_EXTS, scanShowDir, buildIndex, findMedia, listMissing, formatMissing, splitName, norm };
