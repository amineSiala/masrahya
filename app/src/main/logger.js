'use strict';
// Append-only log in show/logs/YYYY-MM-DD.log. Never throws, never blocks.
const fsp = require('fs/promises');
const path = require('path');

function createLogger() {
  let dir = null;
  let chain = Promise.resolve();
  const early = []; // lines logged before the show folder is known
  let errors = 0;

  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;

  // Without a console (started by lancer.bat) stdout may be closed: ignore that.
  for (const stream of [process.stdout, process.stderr]) {
    if (stream && typeof stream.on === 'function') stream.on('error', () => {});
  }

  function append(d, line) {
    const file = path.join(dir, `${day(d)}.log`);
    chain = chain.then(() => fsp.appendFile(file, line, 'utf8')).catch(() => {});
  }

  function write(level, msg) {
    const d = new Date();
    const line = `${time(d)} ${level.toUpperCase().padEnd(5)} ${msg}\n`;
    if (level === 'error') errors++;
    try {
      (level === 'error' ? console.error : console.log)(line.trimEnd());
    } catch (_) {
      // no console
    }
    if (dir) append(d, line);
    else early.push([d, line]);
  }

  return {
    async setDir(logDir) {
      dir = logDir;
      await fsp.mkdir(dir, { recursive: true }).catch(() => {});
      for (const [d, line] of early.splice(0)) append(d, line);
    },
    info: (m) => write('info', m),
    warn: (m) => write('warn', m),
    error: (m) => write('error', m),
    errorCount: () => errors,
    flush: () => chain,
  };
}

module.exports = { createLogger };
