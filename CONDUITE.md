# CONDUITE — « La Paix de Bibi » (brouillon)

> Conduite son + projection, tirée du texte de la pièce. **C'est un brouillon** : on le corrige pendant les répétitions.
> Claude Code s'en sert pour remplir `show/show.json` (étape M1). Ensuite, la vraie conduite vit dans l'application (mode Éditer). Ce fichier reste la référence et peut être imprimé pour la régie.

## Comment lire ce fichier

- **Top** : le moment exact où la régie clique (une réplique, ou une action sur scène).
- **Src** : `script` = c'est écrit dans le texte · `idée` = une proposition, à garder ou à supprimer.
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
| (enfant) | Qassam | sa photo (sc. 1) |
| Aymen | Colonel Zev | — |
| Mahdi | Bibi | enregistre la voix radio de Bibi (sc. 11) |
| Figurants | policiers, colonels, officier | annonce radio (sc. 1), voix au talkie (sc. 5) |

---

## 0 · Accueil (idée)

Image de scène : `s00-titre.jpg` — l'affiche « La Paix de Bibi ».

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | accueil | entrée du public | Son `musique-accueil.mp3` · boucle · 60 % | idée |

## 1 · La maison

Image de scène : `s01-maison.jpg` — intérieur d'une petite maison pauvre à Gaza.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | drone | la lumière monte (début de scène) | Son `drone-lointain.mp3` · boucle · garder · 40 % · fondu 3 s | script |
| 2 | Qassam | Om-Qassam prend la photo de Qassam | Image `s01-qassam.jpg` · fondu 2 s | idée |
| 3 | toc toc | après « …je n'ai rien à lui donner. Rien. » (larmes) | Son `toc-toc.wav` (ou frappé en vrai) | script |
| 4 | radio | Leila allume la radio | Son `radio-gresillement.wav` · Son `bip-long.wav` · +2 s · Son `annonce-speciale.mp3` · +4 s | script |
| 5 | noir | après « Restez à l'écoute. » (personne ne bouge) | Arrêter gardés · 2 s · Noir · 2 s | script |

Le cue 3 efface la photo de Qassam : elle disparaît quand Om-Qassam remet la photo au mur.

## 2 · Le discours

Image de scène : `s02-salle-de-presse.jpg` — salle de presse vide, pupitre, drapeau.

Bibi (Mahdi) dit tout son discours **en direct, face au public**. Rien n'est enregistré, et il n'y a pas d'effet sonore.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | noir | il ajuste sa cravate face à la caméra éteinte | Noir · 1 s | script |

## 3 · La descente — option Auto

Image de scène : `s03-maison-palestinienne.jpg` — photo d'une maison palestinienne.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | hélico + drones | ouverture de la scène (Auto) | Son `helicoptere.mp3` · +10 s · boucle · garder · 80 % · Son `drones.mp3` · +10 s · boucle · garder · 60 % · Son `humvee-soldats.mp3` · +25 s (à régler) | script |
| 2 | porte | Le père : « Restez près de moi ! » | Son `porte-cassee.wav` · 100 % | script |
| 3 | fin | les soldats ont emmené Leila, la lumière baisse | Arrêter gardés · 6 s · Noir · 6 s | script |

Le son du Humvee est le signal de la mère : « Qui est-ce ?! ».

## 4 · La chaise

Image de scène : `s04-cellule.jpg` — mur de béton nu, une lampe.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | néon | début de scène | Son `neon.mp3` · boucle · garder · 25 % | idée |
| 2 | fin | Leila : « Très bien… Zev. » | Arrêter gardés · 3 s · Noir · 3 s | idée |

## 5 · L'attente

Image de scène : `s05-maison-nuit.jpg` — la maison la nuit, une bougie.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | nuit | début de scène | Son `nuit.mp3` · boucle · garder · 30 % | idée |
| 2 | talkie | Ezzedine craque, elle le serre contre elle (après « Ne te cache pas. Pas devant moi. ») | Son `talkie-gresillement.wav` · Son `voix-talkie-abou-qassam.mp3` · +1,5 s | script |
| 3 | fin | Ezzedine : « Je te le promets » | Arrêter gardés · 3 s · Noir · 3 s | idée |

## 6 · Chez Zev

Image de scène : `s06-appartement.jpg` — appartement moderne.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | musique | début de scène | Son `musique-appartement.mp3` · boucle · garder · 30 % | idée |
| 2 | fin | Zev lui prend doucement la main | Arrêter gardés · 3 s · Noir · 3 s | idée |

## 7 · Le dîner

Image de scène : `s07-salle-a-manger.jpg` — grande salle à manger luxueuse.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | ambiance | début de scène | Son `musique-diner.mp3` · boucle · garder · 25 % | idée |
| 2 | toc toc | « On frappe à la porte » (le serveur prépare les boissons) | Son `toc-toc.wav` (ou frappé en vrai) | script |
| 3 | fin | Bibi lève son verre, tout le monde boit, Leila reste silencieuse | Arrêter gardés · 3 s · Noir · 3 s | idée |

## 8 · Le message

Image de scène : `s08-cave.jpg` — la cave de la résistance (elle sert aussi en scènes 10 et 11).

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | course | après « …on perd des hommes pour rien. » (silence, quelqu'un court) | Son `pas-course.mp3` | script |
| 2 | message | Ezzedine va vers le public et lit | Image `s08-message-leila.jpg` (le message écrit à la main) · fondu 1,5 s | idée |
| 3 | carte | « On attaque la livraison, sur les trois routes. » | Image `s08-carte-trois-routes.jpg` (mer, oliviers, nord, l'usine à l'est) · fondu 1 s | idée |
| 4 | noir | il sort en courant | Noir · 1 s | script |

## 9 · La salle des opérations

Image de scène : `s09-salle-operations.jpg` — bureau, cartes, écrans.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | coupure | Bibi : « …Arrive au résultat ! » | Son `coup-sec.wav` · Noir · 0 s | idée |

## 10 · La victoire

Image de scène : `s08-cave.jpg` — la même cave.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | chanson | Tous : « Falastine horra ! » | Son `ala-3ahdi-ala-dini.mp3` · garder · 100 % | script |
| 2 | fin | fin de la fête (au choix de la mise en scène) | Arrêter gardés · 4 s · Noir · 4 s | idée |

## 10.5 · Un jour plus tôt — option Auto

Image de scène : `s10-5-bureau-bibi.jpg` — le bureau de Bibi.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | panneau | ouverture de la scène (Auto) | Image `s10-5-un-jour-plus-tot.jpg` (texte blanc sur noir) · fondu 0,5 s — option : Son `voix-un-jour-plus-tot.mp3` | script |
| 2 | téléphone | Bibi fait les cent pas, rouge de colère | Son `telephone.mp3` · boucle | script |
| 3 | décroche | Bibi décroche : « Quoi ?! » | (vide) | script |
| 4 | fin + bip | « …Celui qui fait bip. » | Noir · 1 s · Son `bip-faible.wav` · +1,5 s | idée |

Le cue 2 efface le panneau, et le bureau apparaît.

## 11 · La paix au Moyen-Orient — option Auto

Image de scène : `s11-bataille.jpg` — ruines et fumée, très sombre. Les stroboscopes, ce sont les lumières de scène.

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | combat | ouverture de la scène (Auto) | Son `combat.mp3` · boucle · garder · 80 % | script |
| 2 | radio Bibi | Zev : « …J'ai besoin de renforts, maintenant ! » | Son `radio-gresillement.wav` · Son `voix-radio-bibi.mp3` · +0,5 s | script |
| 3 | la cave | on lui couvre la tête d'un sac, changement de lumière | Arrêter gardés · 2 s · Image `s08-cave.jpg` · fondu 2 s · garder | script |
| 4 | électricité 1 | Ezzedine : « Tu as coupé notre lumière. Tiens. » | Son `electricite.mp3` · 100 % | script |
| 5 | électricité 2 | Om-Qassam : « Ça, c'est pour Layla. » | Son `electricite.mp3` · 100 % | script |
| 6 | bip | Om-Qassam : « Sa famille, c'est nous. » (silence) | Son `bip-faible.wav` | script |
| 7 | Leila 1 | Zev commence à rire (un rire triste) | Son `voix-leila-1.mp3` | script |
| 8 | Leila 2 | Ezzedine : « Leila ! Ne viens pas ! je t'aime » | Son `talkie-gresillement.wav` · Son `voix-leila-2.mp3` · +1,5 s | script |
| 9 | EXPLOSION | Leila : « …Papa ! » | Son `bips-acceleres.wav` · Image `blanc.png` · +2,5 s · fondu 0 s · Son `explosion.mp3` · +2,5 s · Noir · +2,8 s · 1,5 s — option : Son `acouphene.mp3` · +3 s · garder | script |

- Cue 3 : l'image de la cave est gardée, donc elle reste pendant les cues 4 à 8.
- Cue 9 : un seul flash blanc ne pose pas de problème. Mais il ne faut jamais faire clignoter le projecteur plus de 3 fois par seconde (risque d'épilepsie).

## 12–13 · La paix de Bibi + Le drapeau — option Continuer

Dans l'app, c'est une seule scène, puisqu'il n'y a pas de noir entre les deux.
Image de scène : **aucune** (noir), pour « Un long silence dans le noir. »

| N° | Bouton | Top | Actions | Src |
|---|---|---|---|---|
| 1 | lumière froide | après le long silence (≈ 5–8 s) | Image `s12-lumiere-froide.jpg` (bleu-gris, sombre) · fondu 8 s · garder | script |
| 2 | musique finale | Leila plante le drapeau | Son `musique-finale.mp3` · fondu 4 s · garder · 70 % | idée |
| 3 | noir | Leila : « Vive la Palestine » | Noir · 2 s | script |
| 4 | saluts | les comédiens reviennent saluer | Image `s00-titre.jpg` · fondu 2 s | idée |

Avec l'option Continuer, l'acouphène du cue 9 de la scène 11 (s'il est utilisé) continue dans le silence.

---

## À préparer

### Images — JPG 1920×1080, dans `show/media/images/`

| Fichier | Contenu | Src |
|---|---|---|
| s00-titre.jpg | l'affiche « La Paix de Bibi » | idée |
| s01-maison.jpg | intérieur d'une petite maison à Gaza | script |
| s01-qassam.jpg | photo de Qassam (l'enfant) | idée |
| s02-salle-de-presse.jpg | salle de presse, pupitre, drapeau | script |
| s03-maison-palestinienne.jpg | photo d'une maison palestinienne | script |
| s04-cellule.jpg | mur de béton nu, une lampe | idée |
| s05-maison-nuit.jpg | la maison la nuit, une bougie | script |
| s06-appartement.jpg | appartement moderne | script |
| s07-salle-a-manger.jpg | grande salle à manger | script |
| s08-cave.jpg | la cave de la résistance | script |
| s08-message-leila.jpg | le message codé, écrit à la main | idée |
| s08-carte-trois-routes.jpg | carte : mer, oliviers, nord, usine à l'est | idée |
| s09-salle-operations.jpg | salle des opérations | script |
| s10-5-un-jour-plus-tot.jpg | « UN JOUR PLUS TÔT », blanc sur noir | script |
| s10-5-bureau-bibi.jpg | le bureau de Bibi | script |
| s11-bataille.jpg | ruines, fumée, très sombre | idée |
| blanc.png | image entièrement blanche (le flash) | script |
| s12-lumiere-froide.jpg | lumière froide bleu-gris, sombre | script |

### Sons — MP3 ou WAV, dans `show/media/sounds/`

Sources gratuites : freesound.org et pixabay.com/sound-effects. Tout télécharger **avant** : il n'y a pas d'internet sur place.

| Fichier | Scène | Src |
|---|---|---|
| drone-lointain.mp3 | 1 | script |
| toc-toc.wav | 1, 7 | script |
| radio-gresillement.wav | 1, 11 | script |
| bip-long.wav | 1 | script |
| porte-cassee.wav | 3 | script |
| helicoptere.mp3 | 3 | script |
| drones.mp3 | 3 | script |
| humvee-soldats.mp3 | 3 | script |
| talkie-gresillement.wav | 5, 11 | script |
| pas-course.mp3 | 8 | script |
| ala-3ahdi-ala-dini.mp3 | 10 | script |
| telephone.mp3 | 10.5 | script |
| bip-faible.wav | 10.5 (idée), 11 | script |
| combat.mp3 | 11 | script |
| electricite.mp3 | 11 | script |
| bips-acceleres.wav | 11 | script |
| explosion.mp3 | 11 | script |
| musique-accueil.mp3, neon.mp3, nuit.mp3, musique-appartement.mp3, musique-diner.mp3, coup-sec.wav, acouphene.mp3, musique-finale.mp3 | 0, 4, 5, 6, 7, 9, 11, 13 | idée |

### Voix à enregistrer — dans `show/media/sounds/`

1. Enregistrer au téléphone, dans un endroit calme.
2. Ouvrir le fichier dans Audacity : Effet → égaliseur « Filter Curve EQ ».
3. Choisir le préréglage « Walkie-talkie » pour le talkie, ou « AM Radio » pour la radio (noms anglais ; ils peuvent être traduits en français).
4. Exporter en MP3.

| Fichier | Texte | Qui | Scène |
|---|---|---|---|
| annonce-speciale.mp3 | « ANNONCE SPÉCIALE. Dans quelques minutes, le Premier ministre israélien va parler au monde. Un grand discours… pour la paix. Restez à l'écoute. » | un figurant (voix de radio) | 1 |
| voix-talkie-abou-qassam.mp3 | « Abou-Qassam… On a besoin de toi. Tout de suite. » | l'officier (figurant) | 5 |
| voix-radio-bibi.mp3 | « Ne t'inquiète pas, Zev. Ils arrivent. Ils arrivent. » (très calme) | Mahdi | 11 |
| voix-leila-1.mp3 | « Maman ? Papa ? C'est moi ! Ils m'ont sortie ! J'arrive ! » | Fatma | 11 |
| voix-leila-2.mp3 | « Papa ? Je n'entends rien… Papa ! » | Fatma | 11 |
| voix-un-jour-plus-tot.mp3 (option) | « Un jour plus tôt. » | au choix | 10.5 |

## Points à décider

- **Qui tient la régie pendant le spectacle ?** Amine joue Ezzedine.
- Les cues `idée` : on les garde ou on les supprime ?
- Le délai « à régler » du Humvee (scène 3) se cale pendant la répétition technique.
