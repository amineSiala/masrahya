/*
 * Régie window: UI only. It sends intents to main and renders the state main
 * pushes (about 10×/s while something is pending or playing).
 * Elements are updated in place, never rebuilt on every push: a button replaced
 * between mousedown and mouseup would lose the click.
 */
(function () {
  'use strict';
  const api = window.api;
  const $ = (id) => document.getElementById(id);

  const ui = {
    state: null,
    view: 'home',
    lastSceneId: null,
    awaitSceneId: null,
    listKey: null,
    gridKey: null,
    shieldUntil: 0,
    volumeDragging: false,
    noirGuardUntil: 0,
    items: new Map(), // "En cours" rows by item id
  };

  const reportError = (msg) => api.send('log', { level: 'error', msg: `regie: ${msg}` });
  window.addEventListener('error', (e) => reportError(e.message));
  window.addEventListener('unhandledrejection', (e) => reportError(String((e.reason && e.reason.message) || e.reason)));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function setText(node, text) {
    const t = text == null ? '' : String(text);
    if (node.textContent !== t) node.textContent = t;
  }

  // After a view change the layout moves under the cursor: ignore clicks for a moment,
  // so a double-click on a scene can never fire a cue of the new screen.
  const shield = (ms = 500) => (ui.shieldUntil = performance.now() + ms);
  const shielded = () => performance.now() < ui.shieldUntil;

  // ---- static texts ----------------------------------------------------------------
  function initTexts() {
    document.title = FR.appTitle;
    setText($('btn-home'), FR.backToScenes);
    setText($('btn-output'), FR.projectorButton);
    $('btn-output').title = FR.projectorButtonTip;
    setText($('p-label'), FR.prochain);
    $('preview').title = FR.previewTip;
    setText($('encours-title'), FR.enCours);
    setText($('btn-stop'), FR.stop);
    $('btn-stop').title = FR.stopTip;
    setText($('btn-noir'), FR.noir);
    $('btn-noir').title = FR.noirTip;
    setText($('vol-label'), FR.volume);
    setText($('btn-next-scene'), FR.nextScene);
    setText($('quit-question'), FR.quitQuestion);
    setText($('quit-yes'), FR.quitYes);
    setText($('quit-no'), FR.quitNo);
    $('missing').title = FR.missingCountTip;
  }

  // ---- keyboard: Esc = STOP, Ctrl+E = edit mode, nothing else fires anything --------
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        api.send('stopAll');
        return;
      }
      if (e.ctrlKey && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        toast({ level: 'info', text: FR.editSoon });
        return;
      }
      const t = e.target;
      const typing = t && ((t.tagName === 'INPUT' && t.type !== 'range') || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (!typing) e.preventDefault(); // Space/Enter on a focused button, arrows on the slider…
    },
    true
  );
  // Buttons never take the focus, so the keyboard can never "click" them.
  document.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) e.preventDefault();
  });
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => e.preventDefault());

  // ---- clicks ------------------------------------------------------------------------
  $('scene-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scene]');
    if (!b || shielded()) return;
    shield();
    const id = b.dataset.scene;
    const s = ui.state;
    if (s && s.scene && s.scene.id === id) {
      setView('scene'); // the scene already playing: just go back to it, never reopen it
      return;
    }
    ui.awaitSceneId = id;
    api.send('openScene', { sceneId: id });
  });

  $('cue-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cue]');
    const s = ui.state;
    if (!b || shielded() || !s || !s.scene) return;
    api.send('fireCue', { sceneId: s.scene.id, cueId: b.dataset.cue });
  });

  $('btn-lancer').addEventListener('click', () => {
    if (!shielded()) api.send('lancer');
  });
  $('btn-stop').addEventListener('click', () => api.send('stopAll'));
  $('btn-noir').addEventListener('click', () => {
    if (performance.now() < ui.noirGuardUntil) return; // a double-click would flash the projector
    ui.noirGuardUntil = performance.now() + 400;
    api.send('toggleNoir');
  });
  $('btn-next-scene').addEventListener('click', () => {
    if (!shielded()) api.send('nextScene');
  });
  $('btn-home').addEventListener('click', () => {
    shield();
    setView('home');
  });
  $('btn-output').addEventListener('click', () => api.send('output:reposition'));
  $('encours').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stop]');
    if (b) api.send('stopItem', { id: b.dataset.stop });
  });

  const vol = $('vol');
  vol.addEventListener('pointerdown', () => (ui.volumeDragging = true));
  window.addEventListener('pointerup', () => (ui.volumeDragging = false));
  vol.addEventListener('input', () => {
    setText($('vol-value'), `${vol.value} %`);
    api.send('setMasterVolume', { value: Number(vol.value) / 100 });
  });
  vol.addEventListener('change', () => vol.blur());

  $('quit-yes').addEventListener('click', () => api.send('quit:confirm', {}));
  $('quit-no').addEventListener('click', () => ($('modal').hidden = true));
  api.on('quit:ask', () => ($('modal').hidden = false));

  // ---- live preview of the Projecteur (main sends a small JPEG about 4×/s) ----------------
  api.on('preview', ({ url }) => {
    const img = $('preview-img');
    if (url) {
      img.src = url;
      img.hidden = false;
      setText($('preview-text'), '');
    } else {
      img.hidden = true;
      setText($('preview-text'), FR.previewUnavailable);
    }
  });

  // ---- views ----------------------------------------------------------------------------
  function setView(view) {
    ui.view = view;
    render();
  }

  api.on('state', (state) => {
    ui.state = state;
    render();
  });

  function render() {
    const s = ui.state;
    if (!s) return;
    const sceneId = s.scene ? s.scene.id : null;
    if (sceneId !== ui.lastSceneId) {
      // A scene was opened (list click, LANCER, Scène suivante): show its cues
      ui.lastSceneId = sceneId;
      ui.view = sceneId ? 'scene' : 'home';
      ui.awaitSceneId = null;
      shield();
    }
    const inScene = ui.view === 'scene' && !!s.scene;
    $('view-home').hidden = inScene;
    $('view-scene').hidden = !inScene;
    $('btn-home').hidden = !inScene;
    setText($('title'), inScene ? FR.sceneTitle(s.scene.label, s.scene.name) : FR.scenes);

    renderStatus(s);
    renderSceneList(s);
    if (inScene) {
      renderNext(s);
      renderGrid(s);
    }
    renderEnCours(s);
    renderBottom(s);
  }

  function renderStatus(s) {
    const out = s.output || {};
    const status = $('output-status');
    setText(status, out.mode === 'projector' ? FR.outputProjector(out.label) : out.mode === 'test' ? FR.outputTest : '');
    status.classList.toggle('warn', out.mode !== 'projector');
    const missing = $('missing');
    missing.hidden = !s.missingCount;
    setText(missing, s.missingCount ? FR.missingCount(s.missingCount) : '');
  }

  function renderSceneList(s) {
    const list = $('scene-list');
    const key = s.scenes.map((x) => `${x.id}|${x.label}|${x.name}`).join('\n');
    if (key !== ui.listKey) {
      ui.listKey = key;
      list.textContent = '';
      if (!s.scenes.length) list.appendChild(el('p', 'empty', FR.noScenes));
      for (const sc of s.scenes) {
        const b = el('button', 'scene-item');
        b.dataset.scene = sc.id;
        b.appendChild(el('span', 'scene-label', sc.label));
        b.appendChild(el('span', 'scene-name', sc.name));
        b.appendChild(el('span', 'scene-current', FR.currentScene));
        list.appendChild(b);
      }
    }
    const current = new Set(s.scenes.filter((x) => x.current).map((x) => x.id));
    for (const b of list.querySelectorAll('[data-scene]')) b.classList.toggle('current', current.has(b.dataset.scene));
  }

  function renderNext(s) {
    const box = $('prochain');
    const btn = $('btn-lancer');
    const n = s.next;
    if (n && n.type === 'cue') {
      box.className = 'cue';
      setText($('p-num'), n.number);
      setText($('p-note'), n.note);
      setText($('p-top'), n.trigger ? FR.topPrefix + n.trigger : FR.noTop);
      setText(btn, FR.lancerCue(n.number));
      btn.disabled = false;
    } else if (n && n.type === 'scene') {
      box.className = 'scene';
      setText($('p-num'), '');
      setText($('p-note'), FR.nextSceneIs(n.label, n.name));
      setText($('p-top'), '');
      setText(btn, s.nextBlocked ? FR.waitCountdown : FR.openScene(n.label));
      btn.disabled = !!s.nextBlocked;
    } else {
      box.className = 'end';
      setText($('p-num'), '');
      setText($('p-note'), FR.endOfShow);
      setText($('p-top'), '');
      setText(btn, FR.lancer);
      btn.disabled = true;
    }
  }

  function renderGrid(s) {
    const grid = $('cue-grid');
    const sc = s.scene;
    const key = `${sc.id}\n${sc.cues.map((c) => `${c.id}|${c.note}|${c.trigger}`).join('\n')}`;
    if (key !== ui.gridKey) {
      ui.gridKey = key;
      grid.textContent = '';
      if (!sc.cues.length) grid.appendChild(el('p', 'empty', FR.noCues));
      for (const c of sc.cues) {
        const b = el('button', 'cue');
        b.dataset.cue = c.id;
        b.title = c.trigger ? FR.topPrefix + c.trigger : '';
        b.appendChild(el('span', 'cue-num'));
        b.appendChild(el('span', 'cue-note', c.note));
        b.appendChild(el('span', 'cue-badge'));
        grid.appendChild(b);
      }
    }
    const byId = new Map(sc.cues.map((c) => [c.id, c]));
    for (const b of grid.querySelectorAll('[data-cue]')) {
      const c = byId.get(b.dataset.cue);
      if (!c) continue;
      const cls = `cue ${c.status}${c.next ? ' next' : ''}${c.warning ? ' warning' : ''}`;
      if (b.className !== cls) b.className = cls;
      setText(b.querySelector('.cue-num'), c.number);
      const badge = [c.warning ? '⚠' : '', c.countdownSec != null ? FR.fmtSec(c.countdownSec) : c.status === 'done' ? '✓' : '']
        .filter(Boolean)
        .join(' ');
      setText(b.querySelector('.cue-badge'), badge);
    }
  }

  const ICONS = { sound: '♪', image: '▣', video: '▶', black: '■' };

  function itemText(it) {
    const kind = FR.kinds[it.kind] || it.kind;
    const ref = it.cueNumber ? ` · ${FR.cueRef(it.cueNumber)}` : '';
    if (it.pending) return `${kind}${it.name ? ` ${it.name}` : ''} ${FR.pendingIn(it.remainingSec)}${ref}`;
    const name = it.name || kind;
    const extra = [it.loop ? FR.loop : '', it.remainingSec != null ? FR.fmtSec(it.remainingSec) : ''].filter(Boolean).join(' · ');
    return `${name}${extra ? ` — ${extra}` : ''}${ref}`;
  }

  function renderEnCours(s) {
    const ul = $('encours');
    const wanted = s.enCours.length ? s.enCours : [{ id: '__nothing__', nothing: true }];
    const ids = wanted.map((it) => it.id);
    for (const [id, li] of ui.items) {
      if (!ids.includes(id)) {
        li.remove();
        ui.items.delete(id);
      }
    }
    wanted.forEach((it) => {
      let li = ui.items.get(it.id);
      if (!li) {
        li = el('li');
        if (it.nothing) {
          li.className = 'nothing';
          li.textContent = FR.nothing;
        } else {
          li.appendChild(el('span', 'ec-icon'));
          li.appendChild(el('span', 'ec-text'));
          li.appendChild(el('span', 'ec-tag'));
          const x = el('button', 'ec-stop', '✕');
          x.dataset.stop = it.id;
          x.title = FR.stopItemTip;
          li.appendChild(x);
        }
        ui.items.set(it.id, li);
      }
      if (it.nothing) return;
      li.classList.toggle('pending', !!it.pending);
      setText(li.querySelector('.ec-icon'), it.pending ? '~' : ICONS[it.kind] || '•');
      setText(li.querySelector('.ec-text'), itemText(it));
      setText(li.querySelector('.ec-tag'), it.kept ? FR.kept : '');
    });
    // Reorder only when needed: moving a row under the cursor would cancel a click on ✕
    const order = Array.from(ul.children).map((li) => [...ui.items].find(([, v]) => v === li)?.[0]);
    if (order.join('|') !== ids.join('|')) ids.forEach((id) => ul.appendChild(ui.items.get(id)));
  }

  function renderBottom(s) {
    $('btn-noir').classList.toggle('active', !!s.noir);
    if (!ui.volumeDragging) {
      const v = Math.round((s.masterVolume == null ? 1 : s.masterVolume) * 100);
      if (Number(vol.value) !== v) vol.value = String(v);
      setText($('vol-value'), `${v} %`);
    }
    const currentIndex = s.scenes.findIndex((x) => x.current);
    const isLast = currentIndex >= 0 && currentIndex === s.scenes.length - 1;
    $('btn-next-scene').disabled = !s.scenes.length || isLast || s.pendingCount > 0;
  }

  // ---- toasts (bottom right, never block a click) ----------------------------------------
  function toast({ level, text }) {
    const box = $('toasts');
    const t = el('div', `toast ${level || 'info'}`, text);
    box.appendChild(t);
    while (box.children.length > 5) box.firstChild.remove();
    setTimeout(() => t.remove(), level === 'error' ? 10000 : 6000);
  }
  api.on('toast', toast);

  initTexts();
  api.send('regie:ready');
})();
