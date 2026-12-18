'use strict';
const $ = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const src = (id) => 'assets/captures/' + id + '.png';
const mark = (el, active) => el.setAttribute('aria-pressed', String(active));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const captions = {
  'duo-esquisse': [
    'Esquisse',
    'Dessinez votre premier écran.',
    'Tracez les zones de la page, puis décrivez à voix haute ce que vous voulez y placer.',
  ],
  'duo-selection': [
    'Sélection',
    'Pointez le détail à changer.',
    'Sélectionnez un bouton dans la maquette. La télécommande affiche son texte, son apparence et sa destination.',
  ],
  'duo-retouche-modal': [
    'Comparaison',
    'Vérifiez avant d’appliquer.',
    'Shape présente le bouton actuel et sa nouvelle version. Vous pouvez accepter la retouche ou la rejeter.',
  ],
  'duo-retouche-appliquee': [
    'Retouche',
    'Le bouton change, le lien reste.',
    'Le nouveau bouton « Réserver ma séance » ouvre toujours la page Séances. Vous pouvez annuler la modification.',
  ],
  'style-argile': [
    'Argile',
    'Argile',
    'Le même écran avec des tons terre cuite et un titre à empattements.',
  ],
  'style-nuit': ['Nuit', 'Nuit', 'Un fond noir et un titre blanc en grands caractères.'],
  'style-epure': ['Épure', 'Épure', 'Des boutons arrondis et une mise en page aérienne.'],
  'style-dsfr': ['DSFR', 'DSFR', 'Le même écran avec les composants du Système de design de l’État.'],
  'carte-parcours': [
    'Parcours',
    'Où mène ce bouton ?',
    'Reliez chaque bouton à sa destination et suivez le chemin de vos visiteurs, de l’accueil à la confirmation.',
  ],
  'variantes': [
    'Variantes',
    'Comparez trois mises en page.',
    'Agrandissez une proposition, comparez-la à l’original, puis gardez celle qui convient le mieux.',
  ],
  'utiliser-seances': [
    'Essai',
    'Essayez le parcours de réservation.',
    'Choisissez un créneau et passez à l’inscription pour vérifier chaque étape avant de partager la maquette.',
  ],
  'autonome-commentaire': [
    'Partage',
    'Recueillez les avis au bon endroit.',
    'Envoyez un seul fichier HTML. Vos collègues peuvent parcourir la maquette hors ligne et laisser une remarque sur un élément précis.',
  ],
};
const gallery = [
  'duo-esquisse',
  'variantes',
  'duo-selection',
  'carte-parcours',
  'utiliser-seances',
  'autonome-commentaire',
];
const allShots = Object.keys(captions);
const isPair = (id) => id.startsWith('duo-') || id.startsWith('style-');

// Decode first so rapid changes never leave a caption on the wrong screen.
const versions = new WeakMap();
let retry;
function loadShot(scope, id, update) {
  const request = Symbol();
  versions.set(scope, request);
  const next = new Image();
  next.src = src(id);
  next.decode().then(
    () => {
      if (versions.get(scope) !== request) return;
      if (retry?.scope === scope) $('#problem').hidden = true;
      update(next);
    },
    () => {
      if (versions.get(scope) !== request) return;
      retry = { scope, run: () => loadShot(scope, id, update) };
      const problem = $('#problem');
      (scope.open ? scope : document.body).append(problem);
      problem.hidden = false;
    },
  );
}
$('#problem button').onclick = () => retry?.run();

const styleArt = $('.style-art');
const styleId = () => 'style-' + styleArt.dataset.styleView;
for (const button of all('[data-style]')) {
  button.onclick = () => {
    const name = button.dataset.style;
    const id = 'style-' + name;
    loadShot(styleArt, id, (next) => {
      for (const item of all('[data-style]')) mark(item, button === item);
      styleArt.dataset.styleView = name;
      const img = $('.style-art img');
      img.alt = 'Atelier Estampe en style ' + captions[id][0];
      img.src = next.src;
      $('#style-name').textContent = 'Atelier Estampe · ' + captions[id][0];
      if (!reduceMotion.matches)
        img.animate(
          [
            { clipPath: 'inset(0 3% 0 0)', opacity: 0.68 },
            { clipPath: 'inset(0)', opacity: 1 },
          ],
          { duration: 280, easing: 'ease-out' },
        );
    });
  };
}

let galleryId = gallery[0];
function selectScene(id) {
  const [label, title, caption] = captions[id];
  loadShot($('.fullshot'), id, (next) => {
    galleryId = id;
    for (const item of all('[data-scene]')) mark(item, item.dataset.scene === id);
    $('#scene-title').textContent = title;
    $('#scene-intro').textContent = caption;
    $('.fullshot img').src = next.src;
    $('.fullshot img').alt = label + ' dans Shape. ' + caption;
    $('.fullshot').dataset.sceneId = id;
  });
}
for (const id of gallery) {
  const thumb = new Image();
  thumb.src = 'assets/thumbs/' + id + '.webp';
  thumb.width = 480;
  thumb.height = 270;
  thumb.alt = '';
  const tab = document.createElement('button');
  tab.dataset.scene = id;
  tab.append(thumb, captions[id][0]);
  mark(tab, id === galleryId);
  tab.onclick = () => selectScene(id);
  $('.gallery-nav').append(tab);
}
selectScene(galleryId);

const viewer = $('#viewer');
const viewport = $('.viewport');
let picture = null;
let framing = 'both';
let native = false;
let wanted;
function resizePicture() {
  if (!picture || !viewer.open) return;
  const { naturalWidth: w, naturalHeight: h } = picture;
  const [left, right] = { both: [0, 1], paper: [0, 1168 / 1600], remote: [1181 / 1600, 1] }[framing];
  const cw = Math.round((right - left) * w);
  const scale = native ? 1 : Math.min(viewport.clientWidth / cw, viewport.clientHeight / h);
  Object.assign($('.crop').style, { width: cw * scale + 'px', height: h * scale + 'px' });
  Object.assign($('.crop img').style, { width: w * scale + 'px', left: -left * w * scale + 'px' });
}
function resetPicture() {
  mark($('#native'), native);
  all('[data-cut]').forEach((button) => mark(button, button.dataset.cut === framing));
  resizePicture();
  viewport.scrollTo(0, 0);
}
function display(id, cut = 'both') {
  wanted = id;
  loadShot(viewer, id, (next) => {
    if (!viewer.open) return;
    picture = next;
    framing = isPair(id) ? cut : 'both';
    native = false;
    $('.framing').hidden = !isPair(id);
    $('#view-title').textContent = captions[id][0];
    $('#view-description').textContent = captions[id][2];
    $('.crop img').src = next.src;
    $('.crop img').alt = captions[id][1];
    resetPicture();
  });
}
new ResizeObserver(resizePicture).observe(viewport);
for (const btn of all('[data-open]')) {
  btn.onclick = () => {
    const part = btn.dataset.open;
    viewer.showModal();
    display(
      part === 'gallery' ? galleryId : styleId(),
      part === 'paper' || part === 'remote' ? part : 'both',
    );
  };
}
for (const btn of all('[data-cut]'))
  btn.onclick = () => {
    framing = btn.dataset.cut;
    native = false;
    resetPicture();
  };
$('#native').onclick = () => {
  native = !native;
  resetPicture();
  viewport.focus();
};
function move(direction) {
  const index = (allShots.indexOf(wanted) + allShots.length + direction) % allShots.length;
  display(allShots[index], framing);
}
for (const btn of all('[data-move]')) btn.onclick = () => move(Number(btn.dataset.move));
viewer.onkeydown = (event) => {
  if (native || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  move(event.key === 'ArrowLeft' ? -1 : 1);
};
viewer.onclose = () => {
  versions.delete(viewer);
  if (retry?.scope === viewer) $('#problem').hidden = true;
  picture = null;
  $('.crop img').removeAttribute('src');
  $('#view-title').textContent = '';
  $('#view-description').textContent = '';
};
for (const btn of all('[data-close]')) btn.onclick = () => btn.closest('dialog').close();
