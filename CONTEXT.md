# CONTEXT — « La Paix de Bibi » cue player

> Source of truth for **what** we are building and **why**. **v2**, updated from the full script on 6 Dec 2026.
> The scene-by-scene cue sheet is in **`CONDUITE.md`** (French, printable for the operator).
> Claude Code: read this whole file before writing code. If you make a product decision that is not covered here, add it to §13 "Defaults".

---

## 1. The project in one paragraph

« La Paix de Bibi » is a 30–35 minute satirical play in French by Amine's group. It's about a Palestinian family in Gaza, a daughter infiltrated with the enemy, and a leader who calls the destruction of everyone "peace". It has 13 scenes plus a flashback (10.5). During the show, one Windows laptop drives the projector (the **"data show"**) and the sound.

We are building a minimal desktop **cue player**. The operator opens a scene, and the projector shows that scene's image. Then the operator clicks numbered buttons. Each button fires a small programmed sequence, for example: *play sound X, show image Y, start video Z after N seconds*. Think of a tiny, French, dark-mode QLab.

**Deadline: it must work with the real projector tonight (6 Dec 2026).** Robust and simple beats feature-rich.

## 2. Who runs the Régie

- Amine builds and programs everything, and runs the rehearsals.
- But **Amine plays Ezzedine (the father)**, who is on stage in scenes 1, 3, 5, 8, 10 and 11 (and lies on stage in 12–13). So during performances **someone else runs the Régie**. Assume a non-technical crew member who follows the script.
- What this changes (decided in v2):
  - every cue has a **top**: the line or stage action to click on;
  - a big **PROCHAIN** panel shows the next cue and its top, with a **LANCER** button that fires it;
  - editing is hidden in show mode (Ctrl+E shows it).

## 3. The play at a glance (details in CONDUITE.md)

| App scene | Script | Projector (scene image) | Main sound / visual cues |
|---|---|---|---|
| 0 | Accueil (idea) | title poster | pre-show music |
| 1 | La maison | small house in Gaza | distant drone, knocks, radio static + long beep + recorded "ANNONCE SPÉCIALE", noir |
| 2 | Le discours | press room | Bibi's speech, said live to the audience (nothing recorded, no sound effects); noir at the end |
| 3 | La descente | Palestinian house | helicopter + drones at +10 s (kept), Humvee & soldiers, door break, slow fade |
| 4 | La chaise | concrete cell | neon hum (idea) |
| 5 | L'attente | the house at night | walkie-talkie crackle + recorded voice |
| 6 | Chez Zev | modern apartment | soft music (idea) |
| 7 | Le dîner | grand dining room | knock at the door; dinner music (idea) |
| 8 | Le message | resistance cellar | running footsteps; Leila's handwritten message and a map of the 3 routes (ideas); noir |
| 9 | La salle des opérations | operations room | cliffhanger cut to black (idea) |
| 10 | La victoire | the cellar | the song « Ala 3ahdi ala dini » |
| 10.5 | Un jour plus tôt | Bibi's office | "UN JOUR PLUS TÔT" card (an image), phone ringing |
| 11 | La paix au Moyen-Orient | ruins, smoke | combat loop, Bibi's calm radio voice, cut to the cellar, electric shocks ×2, faint beep, Leila's voice ×2 on the talkie, accelerating beeps → **white flash + explosion → total black** |
| 12–13 | La paix de Bibi · Le drapeau | none (black), then a slow cold light | long silence, final music (idea), noir, curtain call |

Scenes 12 and 13 are one app scene because there is no blackout between them. The 5 recorded voices, and who records each one, are listed in CONDUITE.md under "Voix à enregistrer".

## 4. Show-night setup

- **Hardware:** one Windows 10/11 x64 laptop, plus the projector on HDMI as a **second screen in "Étendre / Extend" mode** (Win+P).
- **Sound:** laptop output → speakers or mixer (sometimes HDMI), so the audio output device must be selectable.
- **Venue:** assume **no internet**. The app is 100% offline.
- **Golden rule:** the audience only ever sees show content on the projector. No desktop, cursor, window frame, popup or white flash.
- **Stage lights are separate** (strobes, "lumière froide", fades); the app only drives the projector and the sound. But every "Noir" in the script needs a projector "Noir" cue too, or the projector would light up the blackout.

## 5. Vocabulary

| In code | In the UI (French) | Meaning |
|---|---|---|
| show | Spectacle | The whole play: settings + ordered scenes. Stored in `show/show.json` |
| scene | Scène | Has a **label** ("10.5", "12–13"), a name, a **scene image** (or none = black), two options and ordered cues |
| scene image | Image de scène | Base picture on the projector for the whole scene |
| cue | Cue | A numbered button (number = position in the scene) + a short note. Clicking it runs its actions |
| top | Top | The line or stage action the operator waits for before clicking a cue |
| action | Action | One step of a cue: sound, image, video, stop kept items, fade to black |
| delay | Délai (s) | Seconds between the click and the action starting |
| loop | Boucle | The sound/video repeats until it is stopped |
| keep | Garder | The sound **or picture** survives later cues until it is stopped explicitly |
| output window | Projecteur | Fullscreen black window on the projector |
| operator window | Régie | The UI on the laptop screen |
| next panel | PROCHAIN | Shows the next cue, its top, and the LANCER button |
| STOP | STOP | Emergency: fades out everything (kept items too) in ~1 s. The scene image stays |
| NOIR | NOIR | Toggle: black over the whole projector. Sound is not affected |

## 6. Operator flow

1. Launch (`lancer.bat`). The Régie opens on the laptop, and the Projecteur opens fullscreen and **black** on the projector.
2. Home = the list of scenes ("0 · Accueil", "1 · La maison", … "10.5 · Un jour plus tôt", "12–13 · …").
3. Click a scene → everything from before fades out (~1 s) → the scene image fades in → the Régie shows the cue grid and the PROCHAIN panel.
4. Wait for the top shown in PROCHAIN, then click **LANCER** (or click a numbered button directly). Delayed actions show a countdown.
5. After the scene's last cue, PROCHAIN offers "Ouvrir la scène suivante".
6. STOP and NOIR are always on screen. Esc = STOP.

## 7. Cue rules (decided: implement exactly)

1. **Clean start:** clicking a cue fades out (1 s by default) everything from earlier cues, sounds and pictures. It also cancels their delayed actions that haven't started yet. Only **kept** items survive.
2. **Garder (keep)**, on sounds, images and videos: a kept item survives the following cues.
   - A kept picture is still **replaced** as soon as a later action shows a new picture.
   - A kept item stops only through one of these:
     - an "Arrêter les éléments gardés" action (it stops only items kept *before* that cue),
     - its ✕ in the "En cours" list,
     - STOP,
     - opening a scene (unless that scene has "Laisser continuer les éléments gardés" ticked).
3. **Delays:** each action starts at its own delay after the click (decimals OK, e.g. 2.5 s).
4. **Loop:** sounds and videos can loop until they are stopped.
5. **The scene image is the base layer.** It's visible when the scene opens and whenever no cue picture is on top of it. It can be **none** (black): scene 12 starts "in the dark".
6. **Video end, chosen per video:** back to the scene image (default), freeze on the last frame, or fade to black.
7. **Fades:** stopping always uses the stop fade (setting, 1 s by default). Each picture/sound can also have its own fade-in.
8. **Clicking again restarts:** clicking a cue that is still running restarts it from zero (rule 1 applies). Kept items started by that same cue are replaced, never doubled.
9. **Double-click guard:** a second click on the same cue within 1 s is ignored. LANCER ignores clicks within 1 s of any cue firing.
10. **Nothing fires by itself**, except the delayed actions of the cue you clicked, and the scene option "Lancer le cue 1 à l'ouverture".
11. **Pictures:** each new image/video replaces the current picture with a crossfade. If the picture to show is already on screen (same file), it stays untouched (no flicker).
12. **Empty cues are valid:** a cue with no actions just clears (rule 1). Example: in scene 10.5, Bibi picks up the phone and the ringing stops.

## 8. What a cue can do

| Action (UI) | Settings |
|---|---|
| Son | file, delay, volume, fade-in, loop, keep |
| Image | file, delay, fade-in, keep |
| Vidéo | file, delay, fade-in, volume, loop, keep, at the end: scene image / freeze / black |
| Arrêter les éléments gardés | delay, which (all, or one), fade |
| Fondu au noir | delay, fade duration |

**Not wanted in v1** (asked and declined):
- text on screen (title cards like "UN JOUR PLUS TÔT" are just images);
- auto-continue to the next cue;
- live microphone effects;
- a keyboard GO key, a presentation clicker, a phone remote.

## 9. Régie (operator window)

```
 ← Scènes      Scène 3 · La descente                         [Réglages]
───────────────────────────────────────────────┬───────────────────────
  PROCHAIN  2 · porte                          │ ┌───────────────────┐
  Top : Le père : « Restez près de moi ! »     │ │  aperçu           │
  [ LANCER 2 ]                                 │ │  du projecteur    │
                                               │ └───────────────────┘
  ┌────────┐  ┌────────┐  ┌────────┐           │ En cours
  │   1    │  │   2    │  │   3    │           │ > hélico (gardé)  [x]
  │ hélico │  │ porte  │  │  fin   │           │ > drones (gardé)  [x]
  └────────┘  └────────┘  └────────┘           │ ~ humvee dans 4,2 s
───────────────────────────────────────────────┴───────────────────────
 [  STOP  ]   [ NOIR ]   Volume ━━━━━━○───             Scène suivante →
```

- **PROCHAIN panel** (top left): the next cue's number + note, its **top** in large readable text (≈ 20 px), and a big **LANCER** button. After the last cue it offers the next scene.
- **Cue grid:** each button shows a **big number** + a tiny note; the top appears as a tooltip.
  - States: idle · waiting (countdown) · playing (lit) · done (dimmed ✓) · next (outlined) · problem (⚠ missing or unplayable file).
- **Right column:**
  - a small **live preview** of the projector;
  - the **En cours** list: playing items (name, "gardé" if kept, ✕ to stop just that one) and pending actions ("vidéo dans 4,2 s").
- **Bottom bar:** STOP (red) · NOIR (glows while active) · master volume · Scène suivante →.
- **Look:** dark, low-brightness UI so the laptop doesn't light up the hall. French text, system font (Segoe UI), nothing loaded from the internet.
- **Show mode is the default:** the Éditer controls are hidden. Ctrl+E shows them, with a clear "MODE ÉDITION" banner.

## 10. Edit mode (Éditer): no code needed

- **Scenes:** add, rename, change the label, delete, reorder; choose the scene image or "aucune (noir)"; set the two options ("Lancer le cue 1 à l'ouverture", "Laisser continuer les éléments gardés").
- **Cues:** add, delete, move; edit the note (on the button) and the top.
- **Actions:**
  - add, remove and reorder actions;
  - pick a file (it gets copied into `show/media/…`, so the show folder stays portable);
  - type the delay, volume and fades;
  - tick loop/keep;
  - choose the video end mode;
  - "▶ Tester" fires the cue on the projector.
- **Saving:** autosave on every change + timestamped backups.

## 11. Folder layout

```
masrahiya/
├─ CONTEXT.md        this file
├─ CONDUITE.md       draft cue sheet from the script (French)
├─ MASTER_PROMPT.md  build prompt for Claude Code
├─ CLAUDE.md         created by Claude Code; imports this file
├─ lancer.bat        double-click to start the show
├─ app/              Electron source code
└─ show/             the show itself (copy masrahiya/ to a USB stick and it runs elsewhere)
   ├─ show.json
   ├─ fichiers-manquants.txt   media still missing (regenerated automatically)
   ├─ media/images/   media/sounds/   media/videos/
   ├─ backups/
   └─ logs/
```

- Media paths in `show.json` are relative to `show/`.
- **Naming:** files named exactly as in CONDUITE.md are picked up automatically. The extension may differ: `helicoptere.wav` works for `helicoptere.mp3`.
- **Formats:**
  - Images: JPG or PNG, ideally 1920×1080.
  - Sounds: MP3 or WAV.
  - Video: MP4 (H.264 + AAC). Avoid .mov/.avi/.mkv, which may not play; convert them with HandBrake.

## 12. Non-negotiables for a live show

- 100% offline.
- **Projector:** black at launch (no white flash), hidden cursor, no frame, **never a popup**. Errors only show up on the Régie, as small messages.
- A missing or broken file never crashes or freezes the app. That action is skipped, and the cue shows ⚠.
- Cues react instantly, because each scene's media is preloaded when the scene opens.
- The laptop doesn't sleep or dim during the show.
- The show file is never lost: autosave, atomic writes, backups.
- If the projector is unplugged and replugged, nothing crashes, and one click sends the output back to it.
- Only one copy of the app can run at a time.
- **Flashes:** the white flash in scene 11 is a single flash. Never make the projector flash more than 3 times per second (photosensitive epilepsy).
- **Loud sounds** (explosion, door, combat): set the volumes during the tech rehearsal. Strong, but safe for the front row.

## 13. Decisions

### From the interview (6 Dec 2026)

| Topic | Decision |
|---|---|
| App type | Windows desktop app (Electron), offline; portable .exe later |
| UI language | French |
| Operator | Amine at rehearsals; a crew member during shows (see §2) |
| Firing cues | Clicking: the numbered buttons, or LANCER in the PROCHAIN panel |
| Setup | Edit mode inside the app (the show is first seeded from CONDUITE.md) |
| Extras | Loop until stopped |
| New cue | Stops everything from before (clean start) |
| Stopping | Quick fade ~1 s, adjustable |
| Keeping things across cues | Yes → a "Garder" switch (sounds, and since v2 pictures too) |
| Scene image | Base layer under all cues (can be none) |
| Video end | Per cue (default: back to the scene image) |
| Preview | Yes, a small live preview |
| Buttons | Big number + tiny note |
| Clicking again | Restarts the cue; double-clicks ignored |
| Deadline | Tonight, with the real projector |

### From the script (v2)

- Amine is on stage as Ezzedine → each cue gets a top, plus the PROCHAIN panel, the LANCER button, and show mode by default.
- "Garder" now also works for pictures: in scene 11, the cellar image has to stay during the electric-shock, beep and voice cues.
- Empty cues are allowed (scene 10.5: Bibi picks up the phone and the ringing stops).
- Scene 2 is only Bibi's speech, said live to the audience: nothing recorded and no sound effects. The door only breaks in scene 3.
- A scene image can be "none" (scene 12 starts in the dark).
- A scene label is free text ("10.5", "12–13"); scenes 12 and 13 are one app scene.
- The show is seeded from CONDUITE.md, and media files are matched by name. `show/fichiers-manquants.txt` doubles as the shopping list.

### Defaults (chosen without asking; change freely)

- STOP + NOIR are always visible; Esc = STOP.
- Opening a scene stops kept items too, unless the scene ticks "Laisser continuer les éléments gardés".
- "Lancer le cue 1 à l'ouverture" is on for scenes 3, 10.5 and 11.
- The NOIR button is separate from the "Fondu au noir" action, and manual only.
- Cue number = position in the scene, so adding or moving a cue renumbers the others.
- Images are shown whole (black bars if the ratio differs); a "Remplir l'écran" option is in the settings.
- Master volume in the Régie; the audio output and projector screen are chosen in Réglages.

### Defaults added while building M1 (6 Dec 2026)

- **LANCER never opens the next scene while a countdown is running** (same for "Scène suivante →"). Opening a scene cancels pending actions; this protects scene 11 cue 9 (flash + explosion at +2.5 s) from a nervous second click.
- LANCER's 1 s guard also counts scene openings, so a double-tap never opens a scene *and* fires its cue 1.
- In the scene list, clicking the scene that is already open just goes back to it; it never reopens it (that would stop the kept sounds).
- After any click that changes the Régie screen, clicks are ignored for 0.5 s, so a double-click on a scene can't fire a cue.
- No key fires anything except Esc (STOP) and Ctrl+E (edit mode); buttons never take keyboard focus. NOIR ignores a second click within 0.4 s.
- Opening a scene: the old scene image fades to black, then the new one fades in (each over the stop fade, 1 s). NOIR fades in/out in 0.5 s.
- A picture shown at 0 s by a cue crossfades directly over the previous picture (no dip to the scene image). The "same file stays untouched" rule applies to images and black; a video always restarts from the beginning.
- A video that ends "to black" leaves a black picture, kept if the video was kept.
- Files are found by name anywhere under `show/` (a sound dropped in `media/images/` still works), with any supported extension. New files are picked up while the app runs.
- The Projecteur window stays always on top on the external screen (above the Windows taskbar). When a screen is plugged in, the output moves there by itself; when it is unplugged, it becomes a small test window so it never covers the Régie. "Projecteur ⟳" forces it back.
- `lancer.bat` starts Electron directly and closes its console window, so closing a console can't kill the show.
- The final music of scene 12–13 (kept) plays through the noir and the bows until STOP: no extra cue was invented.

## 14. Open points

- **Who runs the Régie during performances?** (Amine is on stage.)
- The cues marked `idée` in CONDUITE.md: keep or delete?
- The Humvee delay in scene 3 (marked "à régler") gets tuned in the tech rehearsal.
- The projector resolution is unknown, so 1920×1080 images are a safe bet.
- Sound routing at the venue (laptop jack, mixer or HDMI): pick it in Réglages on the night.

## 15. Show-night checklist

- Laptop on mains power. Windows "Ne pas déranger" / "Assistant de concentration" on, notifications off.
- Win+P → Étendre. Projector at its native resolution.
- `show/fichiers-manquants.txt` is empty, and "Vérifier le spectacle" shows no ⚠.
- The 5 voices are recorded and named as in CONDUITE.md.
- Tech rehearsal: fire every cue once with the operator, and set the volumes with the real speakers (explosion!).
- Print CONDUITE.md for the operator.
- Copy the whole `masrahiya` folder to a USB stick as a backup.
