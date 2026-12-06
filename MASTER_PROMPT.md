# MASTER PROMPT — « La Paix de Bibi » cue player (for Claude Code)

## How to use it (for Amine)

1. Open a terminal in `C:\Users\amine\Desktop\masrahiya` and run `claude`.
2. Type: `Read @CONTEXT.md, @CONDUITE.md and @MASTER_PROMPT.md, then follow the master prompt.`
   - If Claude Code already started building from the first version, type this instead: `CONTEXT.md, CONDUITE.md and MASTER_PROMPT.md were updated (v2). Re-read them and adapt what you built.`
3. To go faster tonight, press **Shift+Tab** to switch Claude Code to auto-accept edits.
4. At each **CHECKPOINT**, test what it asks (with the projector plugged in if you can), then reply "OK, continue" or describe what's wrong.
5. While it builds, gather the media from the "À préparer" section of CONDUITE.md:
   - the images and sound effects;
   - the 5 voices (record them with a phone).

   Put them in `show/media/images/` and `show/media/sounds/` with **exactly** the names in CONDUITE.md. `show/fichiers-manquants.txt` tells you what's still missing.

---

## The prompt

You are a senior Electron engineer building a **live-show cue player** for the theatre play « La Paix de Bibi ». It must work **tonight** with a real projector, so prefer simple, robust, boring code over clever code. Read these first:
- `CONTEXT.md`: every product decision (behaviour, UI, rules). It wins on behaviour.
- `CONDUITE.md`: the draft cue sheet, scene by scene, in French. You'll seed the show from it.
- This prompt: the implementation plan. It wins on implementation.

### 0. Start (≈5 min)

1. Create or update `CLAUDE.md`:
   ```markdown
   @CONTEXT.md

   ## Working rules
   - Live-show app: robustness first. Never leave a milestone broken.
   - Plain JavaScript, no framework, no bundler. Dependencies: electron and electron-builder only.
   - UI text in French, only in app/src/shared/fr.js. Code and comments in English.
   - `npm test` must pass before every commit.
   - The draft cue sheet is CONDUITE.md; the live show data is show/show.json (edited in the app).
   ```
2. If `app/` already exists from an earlier run, don't start over: compare it with this prompt and update it.
3. Check `node -v` and `npm -v` (Node 20+ needed). If Node is missing, tell me to run `winget install OpenJS.NodeJS.LTS`, then stop.
4. Run `git init` if needed. Put these in `.gitignore`: `node_modules/`, `dist/`, `app/demo/`, `show/media/`, `show/backups/`, `show/logs/`. Commit.
5. Write a plan of at most 15 lines, then start building right away. Only ask me if you are truly blocked.

### 1. Stack and architecture

- **Stack:** Electron (latest stable) + plain HTML/CSS/JS. No React, no TypeScript, no bundler. electron-builder for the portable .exe (M4).
- **Main process = the brain.** It loads and saves the show, runs the cue engine (state, timers, keep/loop/stop rules), owns both windows and relays commands.
- **`engine.js` is pure:** no Electron imports, with the clock/scheduler and the output port injected, so `node --test` can test it with a fake clock.
- **Projecteur window = a dumb renderer.** It draws the layers, plays all audio and video when told, and reports `started` / `ended` / `error` back. It has no UI at all.
- **Régie window = UI only.** It sends intents (`openScene`, `fireCue`, `lancer`, `stopAll`, `toggleNoir`, `stopItem`, `setMasterVolume`, edits). It renders the state that main pushes, about 10×/s while anything is pending or playing.
- **Security:** a preload with `contextBridge`; `contextIsolation: true`, `nodeIntegration: false`.

```
masrahiya/
  lancer.bat                 double-click launcher (see below)
  app/
    package.json             scripts: start, demo, smoke, test ("node --test"), dist
    src/main/main.js         windows, displays, IPC, power blocker, single instance, logs
    src/main/engine.js       pure cue engine
    src/main/show-store.js   load / validate / fill defaults / atomic save / backups / missing-files list
    src/main/media-import.js copy picked files into show/media/…
    src/preload/preload.js
    src/output/              index.html, output.js, output.css
    src/operator/            index.html, operator.js, editor.js, operator.css
    src/shared/fr.js         every French UI string
    test/engine.test.js
    scripts/make-demo-show.js
  show/                      the real show (CONTEXT.md §11)
```

`lancer.bat`:
```bat
@echo off
cd /d "%~dp0app"
if not exist node_modules call npm install
npm start
```

**Where the show folder is:**
1. the `--show=<dir>` argument, if given;
2. otherwise, in the packaged portable app: `<folder of the .exe>/show` (via `process.env.PORTABLE_EXECUTABLE_DIR`);
3. otherwise (dev): `<masrahiya>/show`.

### 2. Data model: `show/show.json`

```json
{
  "version": 1,
  "title": "La Paix de Bibi",
  "settings": {
    "stopFadeSec": 1,
    "imageFit": "contain",
    "masterVolume": 1,
    "audioOutputDeviceId": "default",
    "outputDisplayId": null
  },
  "scenes": [
    {
      "id": "sc-11",
      "label": "11",
      "name": "La paix au Moyen-Orient",
      "image": "media/images/s11-bataille.jpg",
      "autoStartFirstCue": true,
      "letKeptContinue": false,
      "cues": [
        {
          "id": "cu-11-1",
          "note": "combat",
          "trigger": "ouverture de la scène (Auto)",
          "actions": [
            { "id": "ac-11-1a", "type": "sound", "file": "media/sounds/combat.mp3", "volume": 0.8, "loop": true, "keep": true }
          ]
        },
        {
          "id": "cu-11-3",
          "note": "la cave",
          "trigger": "on lui couvre la tête d'un sac, changement de lumière",
          "actions": [
            { "id": "ac-11-3a", "type": "stopKept", "target": "all", "fadeSec": 2 },
            { "id": "ac-11-3b", "type": "image", "file": "media/images/s08-cave.jpg", "fadeInSec": 2, "keep": true }
          ]
        },
        {
          "id": "cu-11-9",
          "note": "EXPLOSION",
          "trigger": "Leila : « …Papa ! »",
          "actions": [
            { "id": "ac-11-9a", "type": "sound", "file": "media/sounds/bips-acceleres.wav" },
            { "id": "ac-11-9b", "type": "image", "file": "media/images/blanc.png", "delaySec": 2.5, "fadeInSec": 0 },
            { "id": "ac-11-9c", "type": "sound", "file": "media/sounds/explosion.mp3", "delaySec": 2.5 },
            { "id": "ac-11-9d", "type": "fadeToBlack", "delaySec": 2.8, "fadeSec": 1.5 }
          ]
        }
      ]
    },
    {
      "id": "sc-12",
      "label": "12–13",
      "name": "La paix de Bibi + Le drapeau",
      "image": null,
      "autoStartFirstCue": false,
      "letKeptContinue": true,
      "cues": [
        {
          "id": "cu-12-1",
          "note": "lumière froide",
          "trigger": "après le long silence (≈ 5–8 s)",
          "actions": [
            { "id": "ac-12-1a", "type": "image", "file": "media/images/s12-lumiere-froide.jpg", "fadeInSec": 8, "keep": true }
          ]
        }
      ]
    }
  ]
}
```

This is an excerpt: scene 11 (3 of its 9 cues) and the first cue of 12–13. Missing fields take their defaults.

| Object | Fields (default) |
|---|---|
| scene | `id`, `label` (free text: "10.5", "12–13"), `name`, `image` (path, or `null` = black), `autoStartFirstCue` (false), `letKeptContinue` (false), `cues` |
| cue | `id`, `note` (≤ 20 chars, shown on the button), `trigger` (the top, shown in PROCHAIN), `actions` (may be empty) |
| `sound` | `file`, `delaySec` (0), `volume` 0–1 (1), `fadeInSec` (0), `loop` (false), `keep` (false) |
| `image` | `file`, `delaySec` (0), `fadeInSec` (0.5), `keep` (false) |
| `video` | `file`, `delaySec` (0), `fadeInSec` (0.5), `volume` (1), `loop` (false), `keep` (false), `onEnd`: `"scene"` \| `"freeze"` \| `"black"` (`"scene"`) |
| `stopKept` | `delaySec` (0), `target`: `"all"` or the id of a kept action (`"all"`), `fadeSec` (settings.stopFadeSec) |
| `fadeToBlack` | `delaySec` (0), `fadeSec` (2) |

- The cue number shown on the button = its 1-based index in `cues`.
- Ids are stable random strings.
- Paths are relative to the show folder and use forward slashes.
- On load, fill in missing fields with the defaults and keep unknown fields untouched.

### 3. Seed the show from CONDUITE.md (part of M1)

Write `show/show.json` yourself from CONDUITE.md. You don't need a parser; the notation is explained at the top of that file.

- **Scenes:** one app scene per scene heading, from "0 · Accueil" to "12–13 · …":
  - `label` = the part before " · "; `name` = the rest, without the "— option …" suffix or "(idée)";
  - "Image de scène" → `media/images/<file>`, or `null` for "aucune";
  - option "Auto" → `autoStartFirstCue: true`; option "Continuer" → `letKeptContinue: true`.
- **Cues:** one per table row, in order:
  - `note` = the "Bouton" column;
  - `trigger` = the "Top" column, prefixed with "(idée) " when Src is `idée`;
  - `actions` come from the "Actions" column.
- **Reading the actions:**
  - sounds go in `media/sounds/`, images in `media/images/`;
  - `+N s` is the delay, `fondu N s` is the fade-in;
  - a plain `N s` after `Noir` or `Arrêter gardés` is the fade;
  - percentages become volume 0–1;
  - French decimals use a comma (`2,5 s` = 2.5);
  - "(à régler)" values: use the number given;
  - `(vide)` → `actions: []`; "(ou frappé en vrai)" → keep the sound action;
  - skip the "option : …" parts (they're for later).
- Don't invent cues and don't drop any.
- If `show/show.json` already has real content, back it up and ask me before replacing it.
- Generate `show/fichiers-manquants.txt` at startup and after every change, grouped by Images / Sons, listing for each missing file the scene and cue that use it.

### 4. Engine rules (implement exactly; one unit test per rule)

1. `fireCue(sceneId, cueId)`:
   1. Ignore it if the same cue was fired less than 1000 ms ago.
   2. Cancel every pending (not yet started) action of earlier cues.
   3. Fade out (`stopFadeSec`) every playing item except kept ones. If no kept picture remains, the cue picture layer fades out to reveal the scene image.
   4. Stop the kept items that came from this same cue, so a restart never duplicates them.
   5. Schedule each action at its `delaySec` (0 = now). Each firing creates new instance ids.
2. Picture actions (`image`, `video`, `fadeToBlack`) replace the current cue picture, kept or not, with a crossfade. If the same file is already on screen, leave it untouched.
3. `stopKept` only affects kept items that were active **before** its cue fired (`target`: all, or one action id).
4. Kept items stop only through one of these:
   - a `stopKept` action,
   - their ✕ in "En cours",
   - STOP,
   - `openScene`, unless `letKeptContinue` is set.
5. `openScene(sceneId)`:
   1. Cancel pending actions.
   2. Fade out everything (kept items too, unless `letKeptContinue`).
   3. Show the scene image: fade it in, black if `null`, untouched if the same file is already showing. Preload the scene's media.
   4. If `autoStartFirstCue`, fire cue 1.
6. `stopAll()` (STOP button, Esc): cancel pending actions, and fade out all sounds and the cue picture, kept items included. The scene image stays, and NOIR is untouched.
7. `toggleNoir()`: a black overlay on top of everything, faded in and out; audio is untouched. Only the NOIR button changes it.
8. `fadeToBlack` turns the cue picture black. It counts as a picture, so rule 2 applies.
9. When a video ends:
   - `scene` → fade the cue picture out;
   - `freeze` → hold the last frame;
   - `black` → the cue picture turns black;
   - `loop` → it never ends.
10. An empty cue is valid: it only applies steps 1.1–1.4.
11. **Finding files:**
    1. Try the exact path first.
    2. If it's missing, try the same base name with another supported extension in the same folder (sound: mp3/wav/ogg/m4a; image: jpg/jpeg/png/webp/svg; video: mp4/webm).
    3. If it's still missing or unplayable: skip that action, flag the cue ⚠, show a toast in the Régie, log it, and list it in `fichiers-manquants.txt`. The engine never throws.
12. **Next cue (for PROCHAIN):** the cue after the most recently fired one in this scene. When the scene opens, that's cue 1 (or cue 2 if cue 1 auto-started). After the last cue, it's "open the next scene". `lancer()` fires it, ignoring clicks within 1000 ms of any firing.
13. **State pushed to the Régie:**
    - the current scene;
    - each cue's status (`idle` / `pending` / `playing` / `done`, plus the `next` and `warning` flags);
    - the next cue (number, note, trigger) or the next scene;
    - "En cours": pending items with their remaining seconds, and playing items with name, kept flag and remaining time (unless looping);
    - the NOIR flag and the master volume.

Suggested main → output commands:
- `scene:show {url|null, fadeSec}`
- `visual:show {instanceId, kind: image|video|black, url, fadeInSec, volume, loop, onEnd}`
- `visual:clear {fadeSec}`
- `sound:play {instanceId, url, volume, fadeInSec, loop}`
- `sound:stop {instanceId, fadeSec}`
- `noir:set {on, fadeSec}`
- `master:volume {value}`
- `preload {urls}`

Output → main events: `media:started {instanceId, durationSec}`, `media:ended {instanceId}`, `media:error {instanceId, message}`.

### 5. Projecteur window (output)

- **Window:** `BrowserWindow({ frame: false, show: false, backgroundColor: '#000000', webPreferences: { backgroundThrottling: false, … } })`, shown on `ready-to-show`. Never a white flash.
- **Placement:**
  - use `settings.outputDisplayId`, otherwise the first non-primary display in `screen.getAllDisplays()`;
  - call `setBounds(display.bounds)`, then `setFullScreen(true)`;
  - with only one display, open a normal 960×540 window titled "Projecteur (test)".
- **Screen changes:** listen to `display-added` / `display-removed` / `display-metrics-changed` and never crash. The Régie gets a "Projecteur ⟳" button that sends the output back to the external display.
- **Autoplay:** before the app is ready, call `app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')`.
- **Page CSS:** black, `cursor: none`, no scrollbars, no text selection.
- **Layers, bottom → top:** scene image (or black) · cue picture (image / video / black) · NOIR. Crossfades use CSS opacity, and `object-fit` comes from `settings.imageFit` (`contain` by default, `cover` as the option).
- **Audio:** every sound and every video's audio plays in this window.
  - One `HTMLAudioElement` per sound instance.
  - Volume ramps use a Web Audio gain or a `setInterval` ramp, **not** `requestAnimationFrame` (it pauses when the window is hidden).
  - Final volume = action volume × master volume.
  - When an output device is set, call `setSinkId(settings.audioOutputDeviceId)` on the audio and video elements.
- **Preload on `openScene`:** `img.decode()`, `video.preload = 'auto'` + `load()`, `audio.preload = 'auto'`. Release the previous scene's media.
- **Media URLs:** `pathToFileURL(absPath).href`, so names with spaces, accents or Arabic work. Load the pages with `loadFile`.

### 6. Régie window (operator)

- **Layout and states:** see CONTEXT.md §9.
- **PROCHAIN panel = the operator's main tool.** Show the number + note in big type, the trigger at ≈ 20 px, and a large amber **LANCER** button. Make it impossible to miss.
- **Show mode by default:** the edit controls are hidden. Ctrl+E toggles edit mode and shows a "MODE ÉDITION" banner.
- **Look:**
  - dark: background ≈ `#0e0e10`, text ≈ `#d6d6d6`;
  - playing = green, next = amber outline, STOP = red;
  - numbers 48–64 px, note ≈ 12 px (one line, with an ellipsis);
  - system font only.
- **Preview:**
  - main calls `webContents.capturePage()` on the output window every ~250 ms while the Régie is visible;
  - it resizes the capture to ~384 px wide and sends a JPEG dataURL (quality ~60) to an `<img>`;
  - if a capture fails, show "aperçu indisponible" and never crash;
  - if the output renders black while hidden behind the Régie in single-screen test mode, try `app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')`.
- No native dialogs during the show. Toasts appear bottom-right, in the Régie only.
- **Keyboard:** Esc = STOP. Ctrl+E = toggle Éditer. No other key fires anything.

### 7. Éditer (edit mode)

- In edit mode, clicking a cue opens a side panel instead of firing it.
- **Scenes:** add, rename, change the label, delete (inline confirm), move ↑/↓, choose the scene image or "aucune (noir)", set both scene options.
- **Cues:** add (at the end), delete, move ←/→, edit the note and the top.
- **Actions:**
  - buttons: "+ Son", "+ Image", "+ Vidéo", "+ Arrêter les éléments gardés", "+ Fondu au noir";
  - French field labels: Fichier, Délai (s), Volume (%), Fondu d'entrée (s), Boucle, Garder (sounds, images and videos), À la fin : Image de scène / Figer / Noir;
  - move ↑/↓ and delete;
  - "▶ Tester" fires the cue for real.
- **Choosing a file:**
  1. open `dialog.showOpenDialog` with filters;
  2. copy the file into `show/media/images|sounds|videos/`, keeping its name (add `-2`, `-3` if a *different* file already has that name);
  3. store the relative path.
- **Saving:**
  - save 500 ms after each change: write `show.json.tmp`, then rename it;
  - at most once a minute, copy it to `show/backups/show-YYYYMMDD-HHMMSS.json`, and keep the last 30.

### 8. Réglages (settings)

- Écran du projecteur
- Sortie audio (`enumerateDevices`, audiooutput)
- Durée du fondu d'arrêt (1 s by default)
- Images : Image entière / Remplir l'écran
- Dossier du spectacle
- **Vérifier le spectacle:** lists missing files and risky formats (.mov/.avi/.mkv/.wmv) per scene and cue.

### 9. Robustness (all must be true)

- `powerSaveBlocker.start('prevent-display-sleep')`.
- `app.requestSingleInstanceLock()`. A second launch focuses the Régie.
- The user can't close the Projecteur window (hide or ignore). Closing the Régie asks "Quitter le spectacle ?".
- `Menu.setApplicationMenu(null)`. DevTools only in dev (F12).
- `uncaughtException`, `unhandledRejection` and renderer errors are logged to `show/logs/YYYY-MM-DD.log` and never fatal.
- Nothing is loaded from the internet.
- No sync file I/O in main after startup (use `fs.promises`).
- The engine has one scheduler. After STOP or a scene change, no orphan timers remain (test it).

### 10. Demo show and self-check

- `scripts/make-demo-show.js` (Node, no dependencies) generates `app/demo/show/`:
  - 3 scenes;
  - SVG images (a big number + the scene name on a coloured background);
  - WAV tones of different pitch and length (written as raw PCM);
  - a 5 s MP4, only if `ffmpeg` is on the PATH.

  The demo must exercise a kept sound, a kept image, `stopKept`, `fadeToBlack`, an empty cue, a 5 s delay and an auto-started cue 1. It never touches the real `show/`.
- `npm run demo` = `electron . --show=demo/show`.
- `npm run smoke` = demo + `--smoke`: open scene 1, fire cue 1, wait 3 s, check that no error was logged, print `SMOKE OK` and quit. Run it yourself after each milestone. I can't share my screen with you, so never block on `npm start`.

### 11. Milestones (stop at each CHECKPOINT and tell me exactly what to test)

**Tonight**
- **M1 — Moteur + Projecteur + conduite** (~1 h 15): §0–6 except the preview and the editor. That means:
  - the home screen, the scene grid and PROCHAIN/LANCER;
  - STOP / NOIR / Esc;
  - the show seeded from CONDUITE.md (§3) and `fichiers-manquants.txt`;
  - the demo show, green engine tests and `SMOKE OK`.

  → **CHECKPOINT 1:** I run `npm run demo` with the projector plugged in, then `npm start` with the real show and whatever media I have.
- **M2 — Éditer** (~1 h): §7 + autosave and backups.
  → **CHECKPOINT 2:** I tune scenes 3 and 11 with my real files.
- **M3 — Confort de régie** (~45 min): the preview, "En cours" with ✕, every cue state, Réglages, "Vérifier le spectacle" and `lancer.bat`.
  → **CHECKPOINT 3:** a full run-through with the operator, then the acceptance tests below.

**After tonight: M4**
- a portable `.exe` (`npm run dist` → `dist/Masrahiya-Regie.exe`, with `show/` next to it);
- "Imprimer la conduite": an HTML page generated from show.json (scene, number, note, top, actions) → print / PDF;
- an optional "Effet radio" checkbox on sounds (Web Audio band-pass ≈ 300–3000 Hz), so raw phone recordings sound like a radio or talkie;
- `MODE_EMPLOI.md` in French;
- more tests and polish.

**If time runs short:** tell me right away. M1 must be usable on its own: the seeded show + media files dropped in by name are enough to run the play without the editor.

### 12. Acceptance tests (report pass/fail at CHECKPOINT 3)

1. `lancer.bat` → the Régie is on the laptop and the projector is fullscreen black: no cursor, no white flash.
2. Scène 1:
   - opening it shows the house; cue 1 → the drone starts (kept);
   - PROCHAIN shows "2 · Qassam" and its top; LANCER → Qassam's photo;
   - LANCER again → knocks; the photo fades back to the house and the drone continues.
3. Scène 1, cue 4 (radio) → static, the beep at +2 s and the announcement at +4 s, with countdowns in "En cours".
4. Scène 1, cue 5 → the drone fades out and the projector goes black.
5. Scène 3:
   - cue 1 auto-starts → the helicopter + drones at +10 s, the Humvee at its delay;
   - cue 2 → the door; the helicopter + drones keep playing.
6. Double-click cue 2 → a single door sound. Re-click cue 1 → it restarts, and there is still only one helicopter.
7. Scène 11:
   - the combat auto-starts; cue 2 → Bibi's voice over the combat;
   - cue 3 → the combat fades out, and the cellar image appears and stays through cues 4–8;
   - cue 9 → beeps, then a white flash + explosion at +2.5 s, then black at +2.8 s.
8. Scène 12–13 opens on black; cue 1 → the cold light fades in over 8 s.
9. ✕ in "En cours" stops only that item. STOP → everything fades out in ~1 s and the scene image stays. NOIR → black; NOIR again → back.
10. A missing file → ⚠ + a message, and it's listed in `show/fichiers-manquants.txt`; the app keeps working. `helicoptere.wav` is accepted for `helicoptere.mp3`.
11. Unplug the projector → no crash; replug it → "Projecteur ⟳" puts it back fullscreen. Wi-Fi off → everything still works.
12. Show mode has no edit controls until Ctrl+E. Edit a delay and a top, relaunch → the changes are kept, and a backup exists.
13. `npm test` is green, and `npm run smoke` prints `SMOKE OK`.

### 13. Coding rules

- Small, readable files. Comment the *why*. No premature abstractions.
- No new dependency without asking me.
- When a product detail is missing, choose the simplest behaviour consistent with CONTEXT.md, add it to CONTEXT.md §13 "Defaults" and keep going.
- Commit after each milestone ("M1: moteur + projecteur + conduite", …).
- At each checkpoint, write a 5-line summary: what works, how I test it, known issues.
