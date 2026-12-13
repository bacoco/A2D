// Question 4 (partie jsdom) : après `updateComponents` d'un seul composant, les voisins DSFR ne sont pas remontés.
// La sélection d'onglet tenue par le JavaScript du DSFR ne peut se voir que dans un vrai navigateur :
// voir scripts/verif-navigateur.sh et sorties/04-navigateur.txt.
import {describe, test, expect} from 'vitest';
import {fireEvent} from '@testing-library/react';
import {MAJ_ALERTE, MAJ_BOUTON, MAJ_ONGLET_TEXTE, AJOUT_ONGLET} from '../src/ecran';
import {monter, injecter, bouton} from './aide';

async function preparer() {
  const r = await monter();
  const c = r.container;
  const champ = c.querySelector<HTMLInputElement>('.fr-grid-row .fr-input')!;
  const note = c.querySelectorAll<HTMLInputElement>('.fr-tabs__panel')[1].querySelector<HTMLInputElement>('.fr-input')!;
  champ.focus();
  fireEvent.change(champ, {target: {value: 'saisie en cours'}});
  fireEvent.change(note, {target: {value: 'note en cours'}});
  const onglets = [...c.querySelectorAll('.fr-tabs__tab')];
  // Ce que ferait le JavaScript du DSFR au clic sur le 2e onglet : il modifie le DOM, hors de React.
  onglets[0].setAttribute('aria-selected', 'false');
  onglets[1].setAttribute('aria-selected', 'true');
  const panneaux = [...c.querySelectorAll('.fr-tabs__panel')];
  panneaux[0].classList.remove('fr-tabs__panel--selected');
  panneaux[1].classList.add('fr-tabs__panel--selected');
  const boutons = [...c.querySelectorAll('.fr-btns-group .fr-btn')];
  return {...r, c, champ, note, onglets, panneaux, boutons, tableau: c.querySelector('.fr-table')!};
}
const selection = (c: Element) => [...c.querySelectorAll('.fr-tabs__tab')].map(b => b.getAttribute('aria-selected'));
const panneauxChoisis = (c: Element) => [...c.querySelectorAll('.fr-tabs__panel')].map(p => p.classList.contains('fr-tabs__panel--selected'));

describe('Q4 — mise à jour ciblée avec les composants DSFR', () => {
  test('remplacer l’Alerte seule : champ voisin (même nœud, saisie, focus), onglets et boutons intacts', async () => {
    const e = await preparer();
    await injecter(e.moteur, MAJ_ALERTE);
    expect(e.c.querySelector('.fr-alert')!.className).toContain('fr-alert--success');
    expect(e.c.querySelector('.fr-alert__title')!.textContent).toBe('Pièce reçue');
    expect(e.c.querySelector('.fr-grid-row .fr-input')).toBe(e.champ);
    expect(e.champ.value).toBe('saisie en cours');
    expect(document.activeElement).toBe(e.champ);
    expect(e.note.value).toBe('note en cours');
    expect([...e.c.querySelectorAll('.fr-tabs__tab')]).toEqual(e.onglets); // mêmes nœuds
    expect(selection(e.c)).toEqual(['false', 'true']); // React n'a pas réécrit l'état posé hors de lui
    expect(panneauxChoisis(e.c)).toEqual([false, true]);
    expect(e.sortants).toEqual([]);
  });

  test('remplacer UN Bouton du groupe (rendu par le tableau `buttons`) : le groupe relit l’enfant, les voisins restent', async () => {
    const e = await preparer();
    await injecter(e.moteur, MAJ_BOUTON);
    const apres = [...e.c.querySelectorAll('.fr-btns-group .fr-btn')];
    expect(apres.map(b => b.textContent)).toEqual(['Valider', 'Brouillon enregistré', 'Annuler']);
    expect(apres).toEqual(e.boutons); // les trois <button> sont les mêmes nœuds
    expect(e.champ.value).toBe('saisie en cours');
    expect(selection(e.c)).toEqual(['false', 'true']);
    fireEvent.click(bouton(e.c, 'Brouillon enregistré'));
    expect(e.sortants[0].action).toMatchObject({name: 'brouillon', sourceComponentId: 'b_brouillon'});
  });

  test('remplacer un Texte DANS un onglet : seul ce texte change ; onglet choisi et saisies gardés', async () => {
    const e = await preparer();
    await injecter(e.moteur, MAJ_ONGLET_TEXTE);
    expect(e.panneaux[1].querySelector('p')!.textContent).toBe('Texte de l’onglet 2 remplacé seul.');
    expect(e.panneaux[1].querySelector('.fr-input')).toBe(e.note);
    expect(e.note.value).toBe('note en cours');
    expect(selection(e.c)).toEqual(['false', 'true']);
    expect(e.c.querySelector('.fr-table')).toBe(e.tableau);
  });

  test('ajouter un onglet par message : 3 onglets ; les deux premiers et leur contenu sont les mêmes nœuds', async () => {
    const e = await preparer();
    await injecter(e.moteur, AJOUT_ONGLET);
    const apres = [...e.c.querySelectorAll('.fr-tabs__tab')];
    expect(apres.map(b => b.textContent)).toEqual(['Pièces', 'Historique', 'Échanges']);
    expect(apres.slice(0, 2)).toEqual(e.onglets);
    expect(selection(e.c)).toEqual(['false', 'true', 'false']);
    expect(panneauxChoisis(e.c)).toEqual([false, true, false]);
    expect(e.c.querySelectorAll('.fr-tabs__panel')[2].textContent).toBe('Contenu de l’onglet ajouté par message.');
    expect(e.c.querySelector('.fr-table')).toBe(e.tableau);
    expect(e.note.value).toBe('note en cours');
    expect(e.champ.value).toBe('saisie en cours');
    expect(e.sortants).toEqual([]);
  });

  test('updateDataModel sur /nom : le champ DSFR et la cellule liée suivent', async () => {
    const e = await preparer();
    await injecter(e.moteur, [{version: '1.0', updateDataModel: {surfaceId: 'ecran', path: '/nom', value: 'Hedy'}}]);
    expect(e.champ.value).toBe('Hedy');
    expect(e.c.querySelectorAll('.fr-table tbody tr')[2].lastElementChild!.textContent).toBe('Hedy');
    expect(e.note.value).toBe('note en cours');
  });
});
