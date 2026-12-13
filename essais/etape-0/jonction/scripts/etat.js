// État de l'écran lu dans le DOM (à passer à `agent-browser eval`) : onglets, saisies, boutons, alerte, Libre.
(() => {
  const main = document.querySelector('main');
  const onglets = [...main.querySelectorAll('.fr-tabs__tab')];
  const panneaux = [...main.querySelectorAll('.fr-tabs__panel')];
  const champs = [...main.querySelectorAll('.fr-input')];
  if (!window.__temoins) window.__temoins = {onglets: onglets.slice(), champs: champs.slice(), boutons: [...main.querySelectorAll('.fr-btns-group .fr-btn')]};
  const t = window.__temoins;
  const accordeons = [...main.querySelectorAll('[data-composant=Libre] .fr-accordion')].map(a => {
    const b = a.querySelector('.fr-accordion__btn'); const c = a.querySelector('.fr-collapse');
    return {titre: b.textContent, ariaExpanded: b.getAttribute('aria-expanded'), ouvert: c.classList.contains('fr-collapse--expanded'),
      hauteurContenu: Math.round(c.getBoundingClientRect().height), prisEnChargeParLeJsDsfr: c.hasAttribute('data-fr-js-collapse')};
  });
  return JSON.stringify({
    onglets: onglets.map(b => b.textContent.trim()),
    ongletChoisi: onglets.filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.textContent.trim()),
    panneauVisible: panneaux.filter(p => p.classList.contains('fr-tabs__panel--selected') && p.checkVisibility({visibilityProperty: true})).map(p => p.textContent.trim().slice(0, 45)),
    ongletsPrisEnChargeParLeJsDsfr: onglets.filter(b => b.hasAttribute('data-fr-js-tab-button')).length,
    champs: champs.map(c => c.value),
    champAvecLeFocus: champs.indexOf(document.activeElement),
    memesNoeuds: {onglets: t.onglets.every((n, i) => n === onglets[i]), champs: t.champs.every((n, i) => n === champs[i]),
      boutonsDuGroupe: t.boutons.every((n, i) => n === main.querySelectorAll('.fr-btns-group .fr-btn')[i])},
    boutonsDuGroupe: [...main.querySelectorAll('.fr-btns-group .fr-btn')].map(b => b.textContent),
    alerte: main.querySelector('.fr-alert__title').textContent + ' / ' + main.querySelector('.fr-alert').className,
    celluleLiee: main.querySelector('.fr-table tbody tr:last-child td:last-child').textContent,
    accordeons,
  });
})()
