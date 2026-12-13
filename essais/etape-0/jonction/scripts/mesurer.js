// Mesures dans le navigateur (à passer à `agent-browser eval`) : position, taille et styles calculés des éléments DSFR
// de l'écran, relevés de la même façon dans chaque vue. Les positions sont relatives au coin haut-gauche de <main>.
(async () => {
  await document.fonts.ready;
  const main = document.querySelector('main');
  const origine = main.getBoundingClientRect();
  const horsGroupe = e => !e.closest('.fr-btns-group');
  const sondes = [
    ['Page', () => [main]],
    ['FilAriane', '.fr-breadcrumb'], ['FilAriane · lien', '.fr-breadcrumb__link'],
    ['Titre', 'h1'],
    ['Texte (chapeau)', 'p.fr-text--lead'],
    ['Alerte', '.fr-alert'], ['Alerte · titre', '.fr-alert__title'],
    ['Grille', '.fr-grid-row'],
    ['Colonne', '.fr-grid-row [class*="fr-col-"]'],
    ['ChampSaisie', '.fr-grid-row .fr-input-group'], ['ChampSaisie · libellé', '.fr-grid-row .fr-label'], ['ChampSaisie · champ', '.fr-grid-row .fr-input'],
    ['Carte', '.fr-card'], ['Carte · titre', '.fr-card__title'],
    ['GroupeBoutons', '.fr-btns-group'], ['GroupeBoutons · li', '.fr-btns-group li'], ['GroupeBoutons · bouton', '.fr-btns-group .fr-btn'],
    ['Bouton seul', () => [...main.querySelectorAll('.fr-btn')].filter(horsGroupe)],
    ['Onglets', '.fr-tabs'], ['Onglets · liste', '.fr-tabs__list'], ['Onglets · onglet', '.fr-tabs__tab'], ['Onglets · panneau', '.fr-tabs__panel'],
    ['Texte (dans l’onglet)', '.fr-tabs__panel--selected p'],
    ['Tableau', '.fr-table'], ['Tableau · table', '.fr-table table'], ['Tableau · légende', '.fr-table caption'],
    ['Tableau · en-tête', '.fr-table th'], ['Tableau · cellule', '.fr-table td'],
    ['Libre', '[data-composant=Libre]'], ['Libre · accordéon', '.fr-accordion'], ['Libre · bouton', '.fr-accordion__btn'],
  ];
  const PROPRIETES = ['display', 'position', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
    'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'flexGrow', 'flexShrink', 'flexBasis', 'maxWidth',
    'justifyContent', 'alignItems', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor',
    'borderTopWidth', 'borderBottomWidth', 'boxShadow', 'backgroundImage', 'textAlign', 'visibility'];
  const arrondi = n => Math.round(n * 100) / 100;
  const mesures = [];
  for (const [nom, selecteur] of sondes) {
    const elements = typeof selecteur === 'function' ? selecteur() : [...main.querySelectorAll(selecteur)];
    elements.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      mesures.push({
        sonde: elements.length > 1 ? `${nom} [${i + 1}/${elements.length}]` : nom,
        balise: el.tagName.toLowerCase(),
        parent: el.parentElement.tagName.toLowerCase(),
        x: arrondi(r.left - origine.left), y: arrondi(r.top - origine.top), largeur: arrondi(r.width), hauteur: arrondi(r.height),
        styles: Object.fromEntries(PROPRIETES.map(p => [p, s[p]])),
        texte: nom.startsWith('Onglets · panneau') || nom === 'Page' ? undefined : el.textContent.trim().slice(0, 40),
      });
    });
    if (!elements.length) mesures.push({sonde: nom, absent: true});
  }
  return JSON.stringify({
    url: location.href, fenetre: `${innerWidth}x${innerHeight}`,
    main: {largeur: arrondi(origine.width), hauteur: arrondi(origine.height), gauche: arrondi(origine.left)},
    hotes: [...new Set([...main.querySelectorAll('*')].map(e => e.tagName.toLowerCase()).filter(t => t.startsWith('a2ui-')))].sort(),
    nbHotes: [...main.querySelectorAll('*')].filter(e => e.tagName.toLowerCase().startsWith('a2ui-')).length,
    dsfrJs: document.documentElement.getAttribute('data-fr-js'),
    mesures,
  });
})()
