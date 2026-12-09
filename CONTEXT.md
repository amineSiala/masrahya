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
| 1 | La maison | small house in Gaza (one image for the whole scene) | knock done live; one click: FM radio → warning → recorded "ANNONCE SPÉCIALE" → noir |
| 2 | Le discours | press room | a sound before the speech (starts with the scene); the speech itself is said live; noir at the end |
| 3 | La descente | Palestinian house (the scene 1 picture) | helicopter at +10 s (builds up, then loops, kept); it fades out on « Restez près de moi ! »; slow fade |
| 4 | La chaise | concrete cell | quiet music loop |
| 5 | L'attente | the house at night | a song, softly, looping; walkie-talkie crackle + recorded voice |
| 6 | Chez Zev | modern apartment | soft music loop |
| 7 | Le dîner | grand dining room | dinner music loop; knock at the door |
| 8 | Le message | resistance cellar | Leila's handwritten message and a map of the 3 routes (ideas); noir |
| 9 | La salle des opérations | operations room (same picture as 10.5) | cliffhanger cut to black (idea) |
| 10 | La victoire | the cellar | the song « Ala 3ahdi ala dini », with the team's song over it at +5 s |
| 10.5 | Un jour plus tôt | Bibi's office | "UN JOUR PLUS TÔT" card (an image), phone ringing |
| 11 | La paix au Moyen-Orient | ruins, smoke | combat loop, Bibi's calm radio voice, cut to the cellar, electric shocks ×2, faint beep, accelerating beeps → **white flash + explosion → total black**, then Leila's voice ×2 on the talkie in the dark |
| 12–13 | La paix de Bibi · Le drapeau | none (black), then a slow cold light, then the scene 11 ruins | long silence; sad music while Leila cries; Abou Obeida's speech at the slogan; « Vive la Palestine » song + noir; curtain call |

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
12. **Empty cues are valid:** a cue with no actions just clears (rule 1). Example: a cue that only stops what is playing when an actor does something.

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
├─ files/            raw material per scene (context.md brief + image/ + sounds/), turned into show/media/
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
- Empty cues are allowed (scene 10.5 used one when Bibi picked up the phone, until 8 Dec 2026).
- Scene 2 is Bibi's speech, said live to the audience. Since 8 Dec, one recorded sound plays before it, when the scene opens. The door only breaks in scene 3.
- A scene image can be "none" (scene 12 starts in the dark).
- A scene label is free text ("10.5", "12–13"); scenes 12 and 13 are one app scene.
- The show is seeded from CONDUITE.md, and media files are matched by name. `show/fichiers-manquants.txt` doubles as the shopping list.

### Defaults (chosen without asking; change freely)

- STOP + NOIR are always visible; Esc = STOP.
- Opening a scene stops kept items too, unless the scene ticks "Laisser continuer les éléments gardés".
- "Lancer le cue 1 à l'ouverture" is on for scenes 2, 3, 10.5 and 11.
- The NOIR button is separate from the "Fondu au noir" action, and manual only.
- Cue number = position in the scene, so adding or moving a cue renumbers the others.
- Images are shown whole (black bars if the ratio differs); a "Remplir l'écran" option is in the settings.
- Master volume in the Régie; the audio output and projector screen are chosen in Réglages.

### Defaults added while building M1 (6 Dec 2026)

- **LANCER never opens the next scene while a countdown is running** (same for "Scène suivante →"). Opening a scene cancels pending actions; this protects scene 11 cue 7 (flash + explosion at +2.5 s) from a nervous second click.
- LANCER's 1 s guard also counts scene openings, so a double-tap never opens a scene *and* fires its cue 1.
- In the scene list, clicking the scene that is already open just goes back to it; it never reopens it (that would stop the kept sounds).
- After any click that changes the Régie screen, clicks are ignored for 0.5 s, so a double-click on a scene can't fire a cue.
- No key fires anything except Esc (STOP) and Ctrl+E (edit mode); buttons never take keyboard focus. NOIR ignores a second click within 0.4 s.
- Opening a scene: the old scene image fades to black, then the new one fades in (each over the stop fade, 1 s). NOIR fades in/out in 0.5 s.
- If a cue picture covers the old scene image when a scene opens (usually the black of the scene's last cue), the old image is removed at once, under it. Before 8 Dec 2026 it faded out together with the black and showed through it for a moment.
- A picture shown at 0 s by a cue crossfades directly over the previous picture (no dip to the scene image). The "same file stays untouched" rule applies to images and black; a video always restarts from the beginning.
- A video that ends "to black" leaves a black picture, kept if the video was kept.
- Files are found by name anywhere under `show/` (a sound dropped in `media/images/` still works), with any supported extension. New files are picked up while the app runs.
- The Projecteur window stays always on top on the external screen (above the Windows taskbar). When a screen is plugged in, the output moves there by itself; when it is unplugged, it becomes a small test window so it never covers the Régie. "Projecteur ⟳" forces it back.
- `lancer.bat` starts Electron directly and closes its console window, so closing a console can't kill the show.
- The « Vive la Palestine » song of scene 12–13 (kept) plays through the noir and the bows until STOP.

### Scene 1, from `files/secne 1/` (8 Dec 2026)

- One button. **1 · radio → noir**: one click runs the FM radio (fading out from 7 to 9 s under the warning), the warning at +7 s, the recorded announcement at +13.9 s, then at +24.1 s (5 s after the announcement) the projector fades to black.
- The low helicopter loop was dropped (8 Dec 2026): the scene starts in silence. `s01-helicoptere.wav` stays in `show/media/sounds/`, unused.
- The knock at the door is done live. Qassam's photo is dropped: the scene image stays for the whole scene.
- After the noir, the operator opens scene 2 with LANCER: a scene never opens by itself.

### Scenes 2–7, from `files/scene 2` … `files/scene 7` (8 Dec 2026)

- Each scene gets the picture from its folder as its scene image (scene 7's picture arrived later the same day).
- Scenes 8 and 10.5 got their pictures too: the resistance cellar becomes `s08-cave.jpg`, so it also shows in scene 10 and in scene 11's cellar cue; the war room in `files/scene 10.5` becomes Bibi's office, `s10-5-bureau-bibi.jpg`, and scene 9's operations room too (`s09-salle-operations.jpg` is a copy of it).
- **Scene 2:** `bibi_before_speach.mp3` starts by itself when the scene opens and plays once (a 2 s fade was added at its end). Then the existing noir cue.
- **Scene 3:** `s03.mp3` is a full sequence: helicopter approach, bang, hovering, explosion, heartbeat. It replaces the planned helicopter, drones and Humvee. Cue 1 (auto) plays the build-up at +10 s, then a seamless helicopter loop. Cue 2 (« Restez près de moi ! ») stops the helicopter. There is no Humvee sound, so the mother's « Qui est-ce ?! » is set in rehearsal.
- Since 8 Dec 2026 (later), cue 2 has no sound: the explosion + heartbeat was removed, and the helicopter fades out over 2 s instead of 0.5 s, since no explosion covers it any more. `s03-explosion.wav` stays in `show/media/sounds/`, unused.
- The helicopter build-up and loop play at 35 % (was 80 %), set by ear at rehearsal; the master volume is back at 100 %.
- **Scenes 4, 5, 6, 7:** the folder's sound is cue 1, looping quietly under the dialogue (kept) until the scene's end cue fades it out with the noir. In scene 5 it is a song, and it replaces the planned night ambience.
- The end cues of scenes 4–7 are now decided, not ideas.

### Scene 8 (8 Dec 2026)

- The running footsteps cue is removed: the scene starts in silence, and cue 1 is Leila's message. `pas-course.mp3` stays in `show/media/sounds/`, unused.

### Scene 11, from the updated script (8 Dec 2026)

- The explosion now comes before Leila's voices. Cue 7 (Zev starts to laugh) is the beeps → white flash + explosion → black. Cues 8 and 9 are Leila's two talkie lines, in the dark, after the explosion. The line « Leila ! Ne viens pas ! je t'aime » is no longer in the script.
- Black is never kept, so the two voice cues each start with a 0 s "Fondu au noir": the black already on screen stays untouched, and the ruins image doesn't come back.
- The explosion sound is kept, so the first voice cue doesn't cut it; it ends by itself (scene 12–13 lets kept items continue).

### Defaults added while preparing the scenes

- Playing only part of a sound ("the first 7 seconds") is done with a trimmed copy of the file, not with an engine feature.
- A short ambience that loops is turned into a longer crossfaded loop file (≈ 50 s): the Projecteur loops with the audio element, which leaves a gap or a click at the loop point of a short file.
- Files made from `files/` get a scene prefix (`s01-…`) whenever their name could match another scene's file: names match across folders and extensions, so a plain `helicoptere.wav` would also be played in scene 3. Recorded voices keep their names from CONDUITE.md.
- Background sounds under dialogue start at volume = 10^((−26 − I)/20), where I is the file's loudness in LUFS (about −26 LUFS as heard); they are then set by ear at the tech rehearsal.
- Music loops are cut on the music (whole phrases or bars) so the loop point can't be heard.

### All media complete (8 Dec 2026)

- Every file the show references now exists (48 files). The missing ones were made with ElevenLabs (sound effects, music, the message, the map and the ruins) or built exactly in code (white flash, cold light, title cards, the two beep files).
- The cues marked `idée` in CONDUITE.md are all kept; their "(idée)" prefix is gone from the tops.
- `bips-acceleres.wav` is built to stop at 2.45 s so the explosion and flash at +2.5 s follow it directly; generated sounds have their leading silence cut for the same reason.
- Generated sounds are loudness-normalized (voices and one-shots −16 to −12 LUFS, background loops −20 LUFS) before the cue volumes apply.
- `acouphene.mp3` stays an unused option (not in show.json).
- `voix-un-jour-plus-tot.mp3` (scene 10.5) was 11 dB quieter than the other voices (−27 LUFS); it was raised to −16.6 LUFS, Leila's level, with a limiter on the peaks (8 Dec 2026). A new take under that name must be normalized the same way.
- Scene 10.5: the phone rings **once** (`telephone.mp3` is now one ring, ≈ 3 s, cut from the ElevenLabs original at the old loop's level, with a fade-out) and stops by itself. The empty « décroche » cue is removed, so « fin + bip » is cue 3 (8 Dec 2026).

### Scene 13, from the team (8 Dec 2026)

- Sad music (`musique-finale.mp3`) starts on « Maman ! Papa ! » while Leila cries over her parents.
- When she stands for the slogan (« Ils peuvent prendre nos maisons… »), cue 3 fades out **only that music** (a stop-kept action targeted at it), so the kept picture stays.
- Since 8 Dec 2026 (later): the sad music cue also crossfades the projector from the cold light to the scene 11 ruins (`s11-bataille.jpg`, 4 s, kept until the noir of cue 4). Cue 3 also plays an excerpt of Abou Obeida's speech, `s13-abou-oubaida.wav` (1:51, from 19:46 to 21:37 of `files/scene 13/sounds/abou_oubaida.mp3`, cut in its silences, −16 LUFS), so the slogan is no longer in silence. It is not kept: cue 4 fades it out in 1 s if it is still playing.
- The bows (cue 5) show `s13-titre-fin.jpg`: the title in the poster's style (Georgia Bold capitals, white and red, same dark-red vignette), all lines the same size: « LA PAIX DE BIBI » on one line, the thin rule, then « LE SACRIFICE AU SEIN / D’UN MONDE D’HYPOCRISIE » as big as the title. Scene 0 keeps the original poster.
- On « Vive la Palestine », cue 4 starts `leve-palestina.mp3` (kept; « Leve Palestina » by Kofia, Mincer's War Remix, supplied by the team, at 50 % because it is mastered loud) and fades the projector to black; the song carries the bows (cue 5).

### Scene 10, from the team (8 Dec 2026)

- Cue 1 (« Falastine horra ! ») plays « Ala 3ahdi ala dini » and, at +5 s, the team's song (`files/scene 10/sounds/falastine_song.mp3`, 12.5 s, once). While the team's song plays it dominates: « Ala 3ahdi » drops to 10 % (1 s fade at +5 s), then comes back to full as the team's song fades out (+16 to +17.5 s). Both are kept until cue 2 (fin).
- The engine cannot change a playing sound's volume, so the dip is baked into a copy, `s10-ala-3ahdi.wav`. The team's song becomes `s10-falastine.wav` (1.5 s fade-out added, since it ended abruptly) and plays at 50 %, because it is mastered about 6 dB louder.

### Scene 11 beep (9 Dec 2026)

- Cue 6 (« Sa famille, c'est nous. ») plays `s11-bip-5s.wav`: the faint beep of `bip-faible.wav` once a second for 5 s (5 beeps), so the actors have time for « C'est quoi, ça ? » and Zev looking at his jacket. Scene 10.5 keeps the single beep. The beeps are not kept: cue 7 cuts them if it is clicked sooner.

### Scene 13 speech shortened (9 Dec 2026)

- `s13-abou-oubaida.wav` is now only the first 10.7 s of the excerpt (from 19:46 of the team's file), cut at its first long pause (1.3 s, at 10.4 s) with a 0.5 s fade-out. The full 1:51 excerpt is in git history and can be rebuilt from `files/scene 13/sounds/abou_oubaida.mp3`.

## 14. Open points

- **Who runs the Régie during performances?** (Amine is on stage.)
- « Ala 3ahdi ala dini » (scene 10) is a placeholder: an original victory march. Scene 10 plays its ducked copy `s10-ala-3ahdi.wav`, so a real song must be rebuilt into that copy (same dip at +5 s, back up at +16 s).
- The Humvee delay in scene 3 (marked "à régler") gets tuned in the tech rehearsal.
- The projector resolution is unknown, so 1920×1080 images are a safe bet.
- Sound routing at the venue (laptop jack, mixer or HDMI): pick it in Réglages on the night.

## 15. Show-night checklist

- Laptop on mains power. Windows "Ne pas déranger" / "Assistant de concentration" on, notifications off.
- Win+P → Étendre. Projector at its native resolution.
- `show/fichiers-manquants.txt` is empty, and "Vérifier le spectacle" shows no ⚠.
- The 5 voices exist (ElevenLabs takes since 8 Dec; replace them with real recordings under the same names if wanted).
- Tech rehearsal: fire every cue once with the operator, and set the volumes with the real speakers (explosion!).
- Print CONDUITE.md for the operator.
- Copy the whole `masrahiya` folder to a USB stick as a backup.
