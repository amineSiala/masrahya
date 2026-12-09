# CONDUITE — « La Paix de Bibi » (brouillon)

> Conduite son + projection, tirée du texte de la pièce. **C'est un brouillon** : on le corrige pendant les répétitions.
> Claude Code s'en sert pour remplir `show/show.json` (étape M1). Ensuite, la vraie conduite vit dans l'application (mode Éditer). Ce fichier reste la référence et peut être imprimé pour la régie.

## Comment lire ce fichier

- **Top** : le moment exact où la régie clique (une réplique, ou une action sur scène).
- **Src** : `script` = c'est écrit dans le texte · `idée` = une proposition (toutes retenues le 8 déc. 2026) · `choisi` = retenu par Amine (les sons et les images viennent du dossier `files/`).
- **Règle de base** : chaque clic arrête en fondu (~1 s) tout ce qui joue, **sauf ce qui est gardé**.
- **Notation des actions** :
  - `Son helicoptere.mp3 · +10 s · boucle · garder · 80 %` → le son démarre 10 s après le clic, tourne en boucle, survit aux cues suivants, volume 80 %.
  - `Image s08-cave.jpg · fondu 2 s · garder` → l'image apparaît en 2 s et reste pendant les cues suivants.
  - `Arrêter gardés · 3 s` → arrête en fondu tout ce qui était gardé avant ce cue (sons et image).
  - `Noir · 2 s` → fondu au noir du projecteur.
  - `(vide)` → cue sans action : il efface simplement ce qui joue.
- **Options de scène** :
  - **Auto** = le cue 1 part tout seul à l'ouverture de la scène.
  - **Continuer** = ce qui est gardé continue dans cette scène.
- **Fichiers** :
  - Les images vont dans `show/media/images/`, les sons dans `show/media/sounds/`.
  - Il faut **exactement** ces noms. L'extension peut changer : `helicoptere.wav` marche aussi.
  - L'application trouve les fichiers toute seule.

## Distribution

| Comédien·ne | Personnage | Pour la régie |
|---|---|---|
| Fatma | Leila | enregistre la voix de Leila au talkie (sc. 11, ×2) |
| Emna | Om-Qassam, la mère | — |
| Amine | Ezzedine, le père | **sur scène** → quelqu'un d'autre tient la régie pendant le spectacle |
| (enfant) | Qassam | — |
| Aymen | Colonel Zev | — |
| Mahdi | Bibi | enregistre la voix radio de Bibi (sc. 11) |
| Figurants | policiers, colonels, officier | annonce radio (sc. 1), voix au talkie (sc. 5) |

---

## 0 · Accueil

Image de scène : `s00-titre.jpg` — l'affiche « La Paix de Bibi ».

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | accueil | entrée du public | Son `musique-accueil.mp3` · boucle · 60 % | choisi |

## 1 · La maison

Image de scène : `s01-maison.jpg` — intérieur d'une petite maison pauvre à Gaza. Elle reste la même pendant toute la scène.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | radio → noir | Leila allume la radio | Son `s01-radio-fm.wav` · Son `s01-alerte.mp3` · +7 s · Son `annonce-speciale.wav` · +13,9 s · Noir · +24,1 s · 2 s | script |

- Pas d'hélicoptère dans cette scène : elle commence en silence.
- On frappe à la porte **en vrai**, sur scène (après « …je n'ai rien à lui donner. Rien. »). Pas de bouton.
- Le cue 1 enchaîne tout seul : la radio (elle s'efface de 7 à 9 s, sous l'alerte) → l'alerte → l'annonce → 5 s de silence → noir. **Ne rien cliquer pendant ces 24 s** : un nouveau clic relancerait tout depuis le début.
- Après le noir, PROCHAIN propose la scène 2 : cliquer LANCER quand Bibi est en place.
- Les sons viennent de `files/secne 1/` : `s01-radio-fm.wav` = les 9 premières secondes de `Radio FM.mp3`, avec un fondu de sortie de 7 à 9 s ; `s01-alerte.mp3` = `warning.mp3` ; `annonce-speciale.wav` = `Recording - radio.m4a` passé au filtre « radio » (graves coupés sous 300 Hz, aigus au-dessus de 3 400 Hz, médiums renforcés, compression ; même volume perçu que l'original).

## 2 · Le discours — option Auto

Image de scène : `s02-salle-de-presse.jpg` — salle de presse vide, pupitre, drapeau.

Bibi (Mahdi) dit tout son discours **en direct, face au public**. Le discours n'est pas enregistré : le seul son de la scène joue juste avant qu'il parle.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | avant discours | ouverture de la scène (Auto), avant que Bibi parle | Son `s02-avant-discours.wav` · 100 % | choisi |
| 2 | noir | il ajuste sa cravate face à la caméra éteinte | Noir · 1 s | script |

- Le cue 1 part tout seul à l'ouverture de la scène : le son monte pendant 22 s, puis s'éteint en fondu (2 s). Rien à cliquer avant le noir.
- Pour couper le son plus tôt (si Bibi parle avant la fin) : le ✕ du son dans « En cours ».
- Les fichiers viennent de `files/scene 2/` : `s02-salle-de-presse.jpg` = `Gemini_Generated_Image_40ky0q40ky0q40ky.jpg` ; `s02-avant-discours.wav` = `bibi_before_speach.mp3`, avec un fondu de sortie ajouté de 22 à 24 s (l'original s'arrête net, à plein volume).

## 3 · La descente — option Auto

Image de scène : `s03-maison-palestinienne.jpg` — photo d'une maison palestinienne (la même image que la scène 1).

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | hélico + drones | ouverture de la scène (Auto) | Son `s03-montee.wav` · +10 s · garder · 35 % · Son `s03-boucle.wav` · +26,4 s · fondu 2 s · boucle · garder · 35 % | choisi |
| 2 | stop hélico | Le père : « Restez près de moi ! » | Arrêter gardés · 2 s | choisi |
| 3 | fin | les soldats ont emmené Leila, la lumière baisse | Arrêter gardés · 6 s · Noir · 6 s | script |

- Le cue 1 part tout seul à l'ouverture. 10 s plus tard, l'hélicoptère arrive (18 s de montée, avec un choc ≈ 24 s après l'ouverture), puis il tourne en boucle, sans coupure, jusqu'au cue 2.
- Cue 2 : l'hélicoptère s'éteint en 2 s, puis silence. Pas d'explosion ni de battements de cœur.
- Il n'y a plus de son de Humvee : la réplique de la mère « Qui est-ce ?! » se cale en répétition.
- Les sons viennent de `files/scene 3/s03.mp3` : `s03-montee.wav` = ses 18,4 premières secondes, avec un fondu de sortie de 16,4 à 18,4 s ; `s03-boucle.wav` = l'hélicoptère de 10 à 18,5 s (sans le choc de 14,2 s), raccordé sans coupure et répété 7 fois (≈ 53 s). `s03-explosion.wav` (l'explosion et les battements de cœur, de 19 s à la fin) n'est plus utilisé.

## 4 · La chaise

Image de scène : `s04-cellule.jpg` — une cellule nue : murs écaillés, une ampoule nue au plafond, une lourde porte en métal avec un judas grillagé. Elle reste la même pendant toute la scène.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | ambiance | début de scène | Son `s04-ambiance.wav` · boucle · garder · 15 % · fondu 3 s | choisi |
| 2 | fin | Leila : « Très bien… Zev. » | Arrêter gardés · 3 s · Noir · 3 s | choisi |

- La musique d'ambiance monte en 3 s, puis tourne en boucle doucement sous tout le dialogue, sans coupure audible.
- Le cue 2 l'arrête en fondu, en même temps que le noir (3 s).
- Volume réglé pour rester sous les voix (15 %) : à ajuster pendant la répétition technique.
- Fichiers tirés de `files/scene 4/` : `s04-cellule.jpg` = l'image du dossier ; `s04-ambiance.wav` = `s04.mp3` sans son fondu d'entrée ni sa fin, réduit à une phrase musicale de 12,3 s (de 3,5 s à 15,85 s) qui se répète 4 fois (≈ 49 s), avec un fondu enchaîné calé sur la musique, pour que la boucle ne s'entende pas.

## 5 · L'attente

Image de scène : `s05-maison-nuit.jpg` — la maison la nuit, une bougie.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | chanson | début de scène | Son `s05-chanson.wav` · boucle · garder · 20 % · fondu 3 s | choisi |
| 2 | talkie | Ezzedine craque, elle le serre contre elle (après « Ne te cache pas. Pas devant moi. ») | Son `talkie-gresillement.wav` · Son `voix-talkie-abou-qassam.mp3` · +1,5 s | script |
| 3 | fin | Ezzedine : « Je te le promets » | Arrêter gardés · 3 s · Noir · 3 s | choisi |

- La chanson joue doucement sous le dialogue, en boucle sans coupure. Elle continue pendant le talkie et s'efface avec le noir au cue 3.
- Les fichiers viennent de `files/scene 5/` : `s05-maison-nuit.jpg` = `image/Gemini_Generated_Image_map9pnmap9pnmap9.jpg` ; `s05-chanson.wav` = `sounds/s05_song.mp3` sans le silence du début (avant 1,75 s) ni la fin qui s'éteint (après 68,6 s), la fin enchaînée sur le début en fondu de 3 s (boucle de 63,9 s).

## 6 · Chez Zev

Image de scène : `s06-appartement.jpg` — appartement moderne.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | musique | début de scène | Son `s06-musique.wav` · boucle · garder · 20 % · fondu 3 s | choisi |
| 2 | fin | Zev lui prend doucement la main | Arrêter gardés · 3 s · Noir · 3 s | choisi |

- La musique tourne en boucle, doucement, sous les dialogues. Le cue 2 l'arrête en fondu (3 s) en même temps que le noir.
- Fichiers tirés de `files/scene 6/` : `s06-appartement.jpg` = l'image du dossier `image/` ; `s06-musique.wav` = `s06.mp3` (8 mesures puis un accord final) mis en boucle sans coupure : l'accord final se fond en 2,7 s dans le début du morceau, qui commence sur le même accord (boucle de 21,8 s).

## 7 · Le dîner

Image de scène : `s07-salle-a-manger.jpg` — grande salle luxueuse : lustre en cristal, vue sur la ville la nuit, longue table de dîner. Elle reste la même pendant toute la scène.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | musique dîner | début de scène | Son `s07-musique-diner.wav` · boucle · garder · 20 % · fondu 3 s | choisi |
| 2 | toc toc | « On frappe à la porte » (le serveur prépare les boissons) | Son `toc-toc.wav` (ou frappé en vrai) | script |
| 3 | fin | Bibi lève son verre, tout le monde boit, Leila reste silencieuse | Arrêter gardés · 3 s · Noir · 3 s | choisi |

- La musique du dîner tourne en boucle, doucement, sous les dialogues. Elle est gardée : elle continue pendant le cue 2 et s'arrête en fondu avec le noir du cue 3.
- Les fichiers viennent de `files/scene 7/` : `s07-salle-a-manger.jpg` = `image/Gemini_Generated_Image_itlqcnitlqcnitlq.jpg` ; `s07-musique-diner.wav` = `dine_bibi.mp3` mis en boucle sans coupure (la fin s'enchaîne sur le début en fondu de 3 s, ≈ 30 s ; 1 dB plus bas que l'original pour ne pas saturer).

## 8 · Le message

Image de scène : `s08-cave.jpg` — la cave de la résistance (elle sert aussi en scènes 10 et 11).

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | message | Ezzedine va vers le public et lit | Image `s08-message-leila.jpg` (le message écrit à la main) · fondu 1,5 s | choisi |
| 2 | carte | « On attaque la livraison, sur les trois routes. » | Image `s08-carte-trois-routes.jpg` (mer, oliviers, nord, l'usine à l'est) · fondu 1 s | choisi |
| 3 | noir | il sort en courant | Noir · 1 s | script |

- Pas de bruit de course : la scène commence en silence, et le premier cue est le message.
- L'image vient de `files/scene 8/image/` (photo WhatsApp du 6 déc.) : la cave, avec le mur de photos et la carte aux fils rouges (« Zev », « Bibi »). Elle n'est pas en 16:9 (1010×687) : bandes noires à gauche et à droite.

## 9 · La salle des opérations

Image de scène : `s09-salle-operations.jpg` — bureau, cartes, écrans.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | coupure | Bibi : « …Arrive au résultat ! » | Son `coup-sec.wav` · Noir · 0 s | choisi |

- L'image est la même qu'en scène 10.5 (`files/scene 10.5/image/`, photo WhatsApp du 6 déc.) : une salle de commandement, avec des cartes, un écran de bataille et des drapeaux israéliens.

## 10 · La victoire

Image de scène : `s08-cave.jpg` — la même cave.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | chansons | Tous : « Falastine horra ! » | Son `s10-ala-3ahdi.wav` · garder · 100 % · Son `s10-falastine.wav` · +5 s · garder · 50 % | choisi |
| 2 | fin | fin de la fête (au choix de la mise en scène) | Arrêter gardés · 4 s · Noir · 4 s | choisi |

- Un seul clic lance les deux chansons. « Ala 3ahdi ala dini » démarre fort. À +5 s, la chanson de l'équipe (`falastine_song.mp3`, 12,5 s) arrive et domine : « Ala 3ahdi » descend à 10 % en 1 s. Quand la chanson de l'équipe finit (fondu de 1,5 s, vers +17,5 s), « Ala 3ahdi » remonte à pleine puissance en même temps, jusqu'au cue 2 (fin).
- La baisse à 10 % et la remontée sont faites dans le fichier `s10-ala-3ahdi.wav` (copie de `ala-3ahdi-ala-dini.mp3`), car l'application ne sait pas changer le volume d'un son qui joue. `s10-falastine.wav` est `files/scene 10/sounds/falastine_song.mp3` avec un fondu de sortie de 1,5 s (il finissait net). Il part à 50 %, car il est enregistré fort : à régler à la répétition.

## 10.5 · Un jour plus tôt — option Auto

Image de scène : `s10-5-bureau-bibi.jpg` — le bureau de Bibi.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | panneau | ouverture de la scène (Auto) | Image `s10-5-un-jour-plus-tot.jpg` (texte blanc sur noir) · fondu 0,5 s · Son `voix-un-jour-plus-tot.mp3` · +0,5 s | script |
| 2 | téléphone | Bibi fait les cent pas, rouge de colère | Son `telephone.mp3` (une sonnerie, ≈ 3 s) | script |
| 3 | fin + bip | « …Celui qui fait bip. » | Noir · 1 s · Son `bip-faible.wav` · +1,5 s | choisi |

Le cue 2 efface le panneau, et le bureau apparaît. Le téléphone sonne une seule fois et s'arrête tout seul : Bibi décroche quand il veut, il n'y a plus de cue « décroche » (8 déc.).

- L'image vient de `files/scene 10.5/image/` (photo WhatsApp du 6 déc.) : une salle de commandement (cartes, écran de bataille, drapeaux israéliens). Elle sert aussi en scène 9.

## 11 · La paix au Moyen-Orient — option Auto

Image de scène : `s11-bataille.jpg` — ruines et fumée, très sombre. Les stroboscopes, ce sont les lumières de scène.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | combat | ouverture de la scène (Auto) | Son `combat.mp3` · boucle · garder · 80 % | script |
| 2 | radio Bibi | Zev : « …J'ai besoin de renforts, maintenant ! » | Son `radio-gresillement.wav` · Son `voix-radio-bibi.mp3` · +0,5 s | script |
| 3 | la cave | on lui couvre la tête d'un sac, changement de lumière | Arrêter gardés · 2 s · Image `s08-cave.jpg` · fondu 2 s · garder | script |
| 4 | électricité 1 | Ezzedine : « Tu as coupé notre lumière. Tiens. » | Son `electricite.mp3` · 100 % | script |
| 5 | électricité 2 | Om-Qassam : « Ça, c'est pour Layla. » | Son `electricite.mp3` · 100 % | script |
| 6 | bip ×5 | Om-Qassam : « Sa famille, c'est nous. » (silence) | Son `s11-bip-5s.wav` (le bip faible, 1 fois par seconde pendant 5 s) | script |
| 7 | EXPLOSION | Zev comprend et commence à rire (un rire triste, qui se casse) | Son `bips-acceleres.wav` · Image `blanc.png` · +2,5 s · fondu 0 s · Son `explosion.mp3` · +2,5 s · garder · Noir · +2,8 s · 1,5 s — option : Son `acouphene.mp3` · +3 s · garder | script |
| 8 | Leila 1 | dans le noir, après l'explosion (quelques secondes de silence) | Noir · 0 s · Son `voix-leila-1.mp3` | script |
| 9 | Leila 2 | fin de la 1re voix de Leila (« …J'arrive ! ») | Noir · 0 s · Son `talkie-gresillement.wav` · Son `voix-leila-2.mp3` · +1,5 s | script |

- Cue 3 : l'image de la cave est gardée, donc elle reste pendant les cues 4 à 7.
- Cue 7 : les bips accélèrent, puis flash blanc + explosion à 2,5 s, et le noir à 2,8 s. **Ne rien cliquer avant le noir** : un clic trop tôt annulerait le flash, l'explosion et le noir.
- Cue 7 : un seul flash blanc ne pose pas de problème. Mais il ne faut jamais faire clignoter le projecteur plus de 3 fois par seconde (risque d'épilepsie).
- Les voix de Leila (cues 8 et 9) arrivent **après** l'explosion, dans le noir, sur les corps. Leur action « Noir » garde le projecteur noir (sans elle, l'image des ruines reviendrait). L'explosion est gardée : elle n'est pas coupée par le cue 8 et finit toute seule.
- Cue 9 : attendre la fin de la 1re voix, sinon elle est coupée.

## 12–13 · La paix de Bibi + Le drapeau — option Continuer

Dans l'app, c'est une seule scène, puisqu'il n'y a pas de noir entre les deux.
Image de scène : **aucune** (noir), pour « Un long silence dans le noir. »

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | lumière froide | après le long silence (≈ 5–8 s) | Image `s12-lumiere-froide.jpg` (bleu-gris, sombre) · fondu 8 s · garder | script |
| 2 | musique triste | Leila : « Maman ! Papa ! » (elle voit ses parents par terre, elle va pleurer) | Son `musique-finale.mp3` · fondu 4 s · garder · 70 % · Image `s11-bataille.jpg` (les ruines de la scène 11) · fondu 4 s · garder | choisi |
| 3 | slogan + discours | Leila se relève, au centre : « Ils peuvent prendre nos maisons… » | Arrêter gardés : seulement la musique triste · 5 s · Son `s13-abou-oubaida.wav` (discours, ≈ 11 s) · 100 % | choisi |
| 4 | chanson + noir | Leila, face au public : « Vive la Palestine » | Son `leve-palestina.mp3` (« Leve Palestina ») · garder · 50 % · Noir · 2 s | choisi |
| 5 | saluts | les comédiens reviennent saluer (la chanson continue) | Image `s13-titre-fin.jpg` (« La Paix de Bibi » + « Le sacrifice au sein d’un monde d’hypocrisie ») · fondu 2 s | choisi |

- Scène 13, voulu par l'équipe (8 déc.) : la musique triste accompagne Leila qui pleure sur ses parents. Avec elle, les ruines de la scène 11 remplacent la lumière froide (fondu 4 s). Quand Leila se relève, la musique s'efface en 5 s et le discours d'Abou Obeida part (≈ 11 s). Les ruines restent jusqu'au noir. Sur « Vive la Palestine », la chanson part et le projecteur passe au noir ; la chanson continue pendant les saluts, jusqu'à STOP. Si le discours joue encore, il s'efface en 1 s.
- `s13-abou-oubaida.wav` : extrait de `files/scene 13/sounds/abou_oubaida.mp3`, les 10,7 premières secondes à partir de 19:46 (coupé à la première longue pause, fondu de 0,5 s), mis au niveau des autres voix. Raccourci le 9 déc. (avant : 1 min 51).

Avec l'option Continuer, la fin de l'explosion et l'acouphène du cue 7 de la scène 11 (s'il est utilisé) continue dans le silence.

---

## À préparer

**8 déc. 2026 : tout est prêt.** Plus aucun fichier ne manque (`show/fichiers-manquants.txt` est vide). D'où viennent les fichiers :

- **Faits avec ElevenLabs** (originaux bruts dans `files/elevenlabs/`, les autres prises sur la page ElevenLabs « La Paix de Bibi – voix ») : `toc-toc.wav`, `pas-course.mp3`, `coup-sec.wav`, `telephone.mp3`, `combat.mp3`, `electricite.mp3`, `explosion.mp3`, `musique-accueil.mp3`, `musique-finale.mp3`, `ala-3ahdi-ala-dini.mp3`, `s08-message-leila.jpg`, `s08-carte-trois-routes.jpg`, `s11-bataille.jpg`.
- **Fabriqués exactement** (pas d'IA) : `blanc.png`, `s12-lumiere-froide.jpg`, `s10-5-un-jour-plus-tot.jpg`, `s00-titre.jpg`, `s13-titre-fin.jpg`, `bip-faible.wav`, `s11-bip-5s.wav`, `bips-acceleres.wav` (les bips accélèrent pendant 2,45 s et s'arrêtent juste avant l'explosion, à +2,5 s).
- `leve-palestina.mp3` : « Leve Palestina » (Kofia, remix), fourni par l'équipe, 3 min 38. Il est fort : il part à 50 %, à régler à la répétition.
- ⚠ **`ala-3ahdi-ala-dini.mp3` n'est pas la vraie chanson** : c'est une marche de victoire originale (darbouka, chœur), en attendant. La scène 10 joue sa copie `s10-ala-3ahdi.wav` (baissée à 10 % pendant la chanson de l'équipe) : pour mettre la vraie chanson, il faut refaire cette copie à partir d'elle (demander à Claude Code).
- `s10-falastine.wav` : la chanson de l'équipe pour la scène 10 (`files/scene 10/sounds/falastine_song.mp3`, 12,5 s). Elle est forte : elle part à 50 %.
- Préparation : silence du début coupé (l'explosion tombe pile sur le flash), volumes harmonisés, boucles sans coupure pour `combat.mp3` (≈ 56 s) et `musique-accueil.mp3` (≈ 54 s). `telephone.mp3` est une seule sonnerie (≈ 3 s, avec un fondu de sortie). Les volumes se règlent encore à la répétition technique.

### Images — JPG 1920×1080, dans `show/media/images/`

| Fichier | Contenu | Src |
|---|---|---|
| s00-titre.jpg | l'affiche « La Paix de Bibi » | choisi |
| s13-titre-fin.jpg | l'affiche de la fin : « La Paix de Bibi » + « Le sacrifice au sein d’un monde d’hypocrisie » | équipe |
| s01-maison.jpg | intérieur d'une petite maison à Gaza | script |
| s02-salle-de-presse.jpg | salle de presse, pupitre, drapeau | script |
| s03-maison-palestinienne.jpg | photo d'une maison palestinienne | script |
| s04-cellule.jpg | mur de béton nu, une lampe | choisi |
| s05-maison-nuit.jpg | la maison la nuit, une bougie | script |
| s06-appartement.jpg | appartement moderne | script |
| s07-salle-a-manger.jpg | grande salle à manger | script |
| s08-cave.jpg | la cave de la résistance | script |
| s08-message-leila.jpg | le message codé, écrit à la main | choisi |
| s08-carte-trois-routes.jpg | carte : mer, oliviers, nord, usine à l'est | choisi |
| s09-salle-operations.jpg | salle des opérations | script |
| s10-5-un-jour-plus-tot.jpg | « UN JOUR PLUS TÔT », blanc sur noir | script |
| s10-5-bureau-bibi.jpg | le bureau de Bibi | script |
| s11-bataille.jpg | ruines, fumée, très sombre (scènes 11 et 12–13) | choisi |
| blanc.png | image entièrement blanche (le flash) | script |
| s12-lumiere-froide.jpg | lumière froide bleu-gris, sombre | script |

### Sons — MP3 ou WAV, dans `show/media/sounds/`

Sources gratuites : freesound.org et pixabay.com/sound-effects. Tout télécharger **avant** : il n'y a pas d'internet sur place.

| Fichier | Scène | Src |
|---|---|---|
| s01-radio-fm.wav | 1 | script |
| s01-alerte.mp3 | 1 | script |
| s02-avant-discours.wav | 2 | choisi |
| s03-montee.wav, s03-boucle.wav | 3 | choisi |
| s04-ambiance.wav | 4 | choisi |
| s05-chanson.wav | 5 | choisi |
| s06-musique.wav | 6 | choisi |
| s07-musique-diner.wav | 7 | choisi |
| toc-toc.wav | 7 | script |
| radio-gresillement.wav | 11 | script |
| talkie-gresillement.wav | 5, 11 | script |
| s10-ala-3ahdi.wav (fait à partir de ala-3ahdi-ala-dini.mp3), s10-falastine.wav | 10 | choisi |
| telephone.mp3 | 10.5 | script |
| bip-faible.wav | 10.5 | script |
| s11-bip-5s.wav | 11 | équipe |
| combat.mp3 | 11 | script |
| electricite.mp3 | 11 | script |
| bips-acceleres.wav | 11 | script |
| explosion.mp3 | 11 | script |
| musique-accueil.mp3, coup-sec.wav, musique-finale.mp3 | 0, 9, 13 | choisi |
| leve-palestina.mp3 | 13 | équipe |
| s13-abou-oubaida.wav | 13 | équipe |
| acouphene.mp3 (option, pas dans le spectacle) | 11 | idée |

### Voix à enregistrer — dans `show/media/sounds/`

**8 déc. 2026 : les 5 voix manquantes ont été faites avec ElevenLabs** (voix de synthèse, 2 prises chacune, dans `files/voix/`). Les grésillements `talkie-gresillement.wav` et `radio-gresillement.wav` aussi (4 variantes chacun dans `files/gresillements/` ; la variante 1, coupée à 1,6 s et 1 s pour finir juste avant la voix). La prise 1 est dans `show/media/sounds/`, avec le filtre talkie (Leila, l'officier) ou radio (Bibi). Pour essayer la prise 2, ou remplacer par une vraie voix enregistrée : même nom de fichier dans `show/media/sounds/`.

1. Enregistrer au téléphone, dans un endroit calme.
2. Ouvrir le fichier dans Audacity : Effet → égaliseur « Filter Curve EQ ».
3. Choisir le préréglage « Walkie-talkie » pour le talkie, ou « AM Radio » pour la radio (noms anglais ; ils peuvent être traduits en français).
4. Exporter en MP3.

| Fichier | Texte | Qui | Scène |
|---|---|---|---|
| annonce-speciale.wav (✓ enregistrée, filtre radio fait) | « ANNONCE SPÉCIALE. Dans quelques minutes, le Premier ministre israélien va parler au monde. Un grand discours… pour la paix. Restez à l'écoute. » | un figurant (voix de radio) | 1 |
| voix-talkie-abou-qassam.mp3 | « Abou-Qassam… On a besoin de toi. Tout de suite. » | l'officier (figurant) | 5 |
| voix-radio-bibi.mp3 | « Ne t'inquiète pas, Zev. Ils arrivent. Ils arrivent. » (très calme) | Mahdi | 11 |
| voix-leila-1.mp3 | « Maman ? Papa ? C'est moi ! Ils m'ont sortie ! J'arrive ! » | Fatma | 11 |
| voix-leila-2.mp3 | « Papa ? Je n'entends rien… Papa ! » | Fatma | 11 |
| voix-un-jour-plus-tot.mp3 | « Un jour plus tôt. » | au choix | 10.5 |

## Points à décider

- **Qui tient la régie pendant le spectacle ?** Amine joue Ezzedine.
- Le délai « à régler » du Humvee (scène 3) se cale pendant la répétition technique.
