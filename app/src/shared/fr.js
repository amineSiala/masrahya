// Every French UI string lives here. Loaded by main (require) and by both windows (<script>).
(function (root) {
  'use strict';

  // "4,2 s" (French decimal comma); minutes past 60 s: "1:23"
  function fmtSec(sec) {
    if (sec == null || !Number.isFinite(sec)) return '';
    if (sec >= 60) {
      const s = Math.floor(sec);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }
    return `${sec.toFixed(1).replace('.', ',')} s`;
  }

  const FR = {
    fmtSec,

    appTitle: 'Régie — La Paix de Bibi',
    projectorTitle: 'Projecteur',
    projectorTestTitle: 'Projecteur (test)',

    // Header and navigation
    scenes: 'Scènes',
    backToScenes: '← Scènes',
    sceneTitle: (label, name) => `Scène ${label} · ${name}`,
    sceneItem: (label, name) => `${label} · ${name}`,
    currentScene: 'en cours',
    noScenes: 'Aucune scène dans le spectacle.',
    noCues: 'Cette scène n’a pas de cue.',
    projectorButton: 'Projecteur ⟳',
    projectorButtonTip: 'Renvoyer l’image sur l’écran du projecteur',
    outputProjector: (label) => `Projecteur : ${label}`,
    outputTest: 'Projecteur : fenêtre de test (aucun écran externe)',
    missingCount: (n) => (n === 1 ? '1 fichier manquant' : `${n} fichiers manquants`),
    missingCountTip: 'Liste complète : show/fichiers-manquants.txt',

    // PROCHAIN panel
    prochain: 'PROCHAIN',
    topPrefix: 'Top : ',
    noTop: '(pas de top noté)',
    lancer: 'LANCER',
    lancerCue: (n) => `LANCER ${n}`,
    nextSceneIs: (label, name) => `Scène suivante : ${label} · ${name}`,
    openScene: (label) => `OUVRIR ${label}`,
    waitCountdown: 'Décompte en cours…',
    endOfShow: 'Fin du spectacle',
    noSceneOpen: 'Choisissez une scène',

    // Bottom bar
    stop: 'STOP',
    stopTip: 'Arrête tout en fondu (Échap)',
    noir: 'NOIR',
    noirTip: 'Noir total sur le projecteur (le son continue)',
    volume: 'Volume',
    nextScene: 'Scène suivante →',

    // En cours
    enCours: 'En cours',
    nothing: 'Rien en cours',
    kept: 'gardé',
    loop: 'boucle',
    kinds: {
      sound: 'son',
      image: 'image',
      video: 'vidéo',
      black: 'noir',
      fadeToBlack: 'fondu au noir',
      stopKept: 'arrêt des éléments gardés',
    },
    cueRef: (n) => `cue ${n}`,
    pendingIn: (sec) => `dans ${fmtSec(sec)}`,
    stopItemTip: 'Arrêter seulement cet élément',
    previewTip: 'Aperçu du projecteur',
    previewUnavailable: 'aperçu indisponible',

    // Toasts
    where: (sceneLabel, cueNumber) =>
      cueNumber ? `scène ${sceneLabel}, cue ${cueNumber}` : `image de la scène ${sceneLabel}`,
    missingFile: (file, where) => `Fichier introuvable : ${file} (${where}). Action ignorée.`,
    mediaError: (file, where) => `Lecture impossible : ${file} (${where}).`,
    displayAdded: 'Écran externe détecté : le projecteur y est renvoyé.',
    displayRemoved: 'Écran du projecteur débranché : fenêtre de test.',
    showFromBackup: (file) => `show.json illisible : la sauvegarde ${file} a été chargée.`,
    showUnreadable: 'show.json illisible et aucune sauvegarde : spectacle vide.',
    showCreated: 'show.json introuvable : spectacle vide.',
    saveFailed: 'Échec de l’enregistrement de show.json. Nouvel essai au prochain changement.',
    editSoon: 'Mode édition : disponible à l’étape M2.',

    // Quit
    quitQuestion: 'Quitter le spectacle ?',
    quitYes: 'Quitter',
    quitNo: 'Annuler',

    // show/fichiers-manquants.txt
    missingTxt: {
      title: (showTitle) => `FICHIERS MANQUANTS — ${showTitle}`,
      updated: (date, n) => {
        const pad = (x) => String(x).padStart(2, '0');
        const d = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
        const t = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
        return `Mis à jour le ${d} à ${t} · ${n === 1 ? '1 fichier manquant' : `${n} fichiers manquants`}`;
      },
      help: [
        'Déposez chaque fichier dans le dossier indiqué, avec exactement ce nom.',
        'L’extension peut changer : helicoptere.wav remplace helicoptere.mp3.',
        'Ce fichier se met à jour tout seul.',
      ],
      none: 'Aucun fichier manquant. Tout est prêt.',
      groups: { image: 'IMAGES', sound: 'SONS', video: 'VIDÉOS' },
      sceneImage: (label, name) => `scène ${label} · ${name} — image de scène`,
      cueUse: (label, name, n, note) => `scène ${label} · ${name} — cue ${n} « ${note} »`,
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = FR;
  else root.FR = FR;
})(typeof self !== 'undefined' ? self : this);
