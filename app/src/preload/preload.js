'use strict';
// The only bridge between the pages and main. Channels are allow-listed both ways.
const { contextBridge, ipcRenderer } = require('electron');

const SEND = new Set([
  // Régie
  'regie:ready',
  'openScene',
  'fireCue',
  'lancer',
  'nextScene',
  'stopAll',
  'toggleNoir',
  'stopItem',
  'setMasterVolume',
  'output:reposition',
  'quit:confirm',
  // Projecteur
  'output:ready',
  'output:key',
  'media:started',
  'media:ended',
  'media:error',
  // both
  'log',
]);
const RECEIVE = new Set(['state', 'toast', 'quit:ask', 'out', 'preview']);

contextBridge.exposeInMainWorld('api', {
  send(channel, payload) {
    if (SEND.has(channel)) ipcRenderer.send(channel, payload);
  },
  on(channel, callback) {
    if (RECEIVE.has(channel)) ipcRenderer.on(channel, (_event, data) => callback(data));
  },
});
