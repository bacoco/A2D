// Question 3 : l'adaptateur « contrat du catalogue → propriétés react-dsfr », et l'enveloppe `action` au clic.
import {describe, test, expect} from 'vitest';
import {fireEvent} from '@testing-library/react';
import {catalogueVariantes} from '../src/dsfr/catalogue-variantes';
import {versBouton, versChampSaisie, versFilAriane, versGroupeBoutons, versOnglets, versTableau} from '../src/dsfr/adaptateur';
import {monter, hotes, sansHorodatage, bouton} from './aide';

describe('Q3 — adaptateur : fonctions pures', () => {
  test('Bouton : action → onClick ; priorité du catalogue → priority', () => {
    let clics = 0;
    const p = versBouton({libelle: 'Valider', priorite: 'secondaire', action: () => void clics++});
    expect(p).toMatchObject({children: 'Valider', priority: 'secondary'});
    (p.onClick as () => void)();
    expect(clics).toBe(1);
  });
  test('ChampSaisie : valeur ↔ nativeInputProps.value ; onChange appelle le setter', () => {
    const ecrit: string[] = [];
    const p = versChampSaisie({libelle: 'Nom', valeur: 'Ada', aide: 'aide', setValeur: v => void ecrit.push(v)});
    expect(p).toMatchObject({label: 'Nom', hintText: 'aide', nativeInputProps: {value: 'Ada'}});
    p.nativeInputProps!.onChange!({target: {value: 'Grace'}} as never);
    expect(ecrit).toEqual(['Grace']);
  });
  test('GroupeBoutons, Onglets, FilAriane, Tableau : enfants ou listes → tableaux de propriétés', () => {
    const enfants = [{jeton: 'j1', id: 'b1', type: 'Bouton', props: {libelle: 'A', action: () => {}}}, {jeton: 'j2', id: 'b2', type: 'Bouton', props: {libelle: 'B', priorite: 'tertiaire', action: () => {}}}];
    expect(versGroupeBoutons({alignement: 'droite'}, enfants)).toMatchObject({alignment: 'right', inlineLayoutWhen: 'always', buttons: [{children: 'A', priority: 'primary'}, {children: 'B', priority: 'tertiary'}]});
    expect(versOnglets([{jeton: 'j1', id: 'o1', type: 'Onglet', props: {libelle: 'Un'}}], j => `contenu de ${j}`)).toEqual({tabs: [{label: 'Un', content: 'contenu de j1'}]});
    expect(versFilAriane({segments: [{libelle: 'Accueil', lien: '#a'}], pageCourante: 'Ici'})).toEqual({segments: [{label: 'Accueil', linkProps: {href: '#a'}}], currentPageLabel: 'Ici'});
    expect(versTableau({titre: 'T', entetes: ['a'], lignes: [['1'], [undefined]]})).toEqual({caption: 'T', headers: ['a'], data: [['1'], ['']]});
  });
});

describe('Q3 — l’écran entier rendu par les vrais composants react-dsfr dans @a2ui/react', () => {
  test('le DOM est celui de react-dsfr ; les enfants passés en tableau de propriétés n’ont pas d’élément hôte', async () => {
    const {container, sortants} = await monter();
    expect(sortants).toEqual([]); // aucun message d'erreur
    // GroupeBoutons : <ul class="fr-btns-group"> > li > button.fr-btn, écrit par ButtonsGroup de react-dsfr.
    const groupe = container.querySelector('ul.fr-btns-group')!;
    expect([...groupe.querySelectorAll(':scope > li > button.fr-btn')].map(b => [b.textContent, b.className])).toEqual([
      ['Valider', 'fr-btn'], ['Enregistrer le brouillon', 'fr-btn fr-btn--secondary'], ['Annuler', 'fr-btn fr-btn--tertiary']]);
    expect(hotes(groupe)).toEqual([]);
    // Grille : la colonne DSFR est enfant direct de la rangée ; l'hôte de la Colonne est à l'intérieur.
    const colonnes = [...container.querySelectorAll('.fr-grid-row--gutters > [class^="fr-col-"]')];
    expect(colonnes.map(c => c.className)).toEqual(['fr-col-4', 'fr-col-8']);
    expect(colonnes[0].firstElementChild!.tagName.toLowerCase()).toBe('a2ui-react-colonne');
    // Onglets : libellés lus chez les enfants Onglet ; contenu de chaque onglet = enfants du catalogue.
    expect([...container.querySelectorAll('.fr-tabs__tab')].map(b => b.textContent)).toEqual(['Pièces', 'Historique']);
    const panneaux = container.querySelectorAll('.fr-tabs__panel');
    expect(panneaux[0].querySelector('.fr-table caption')!.textContent).toBe('Pièces du dossier');
    expect(panneaux[1].querySelector('.fr-input-group label')!.textContent).toBe('Note');
    // FilAriane et Tableau.
    expect([...container.querySelectorAll('.fr-breadcrumb__link')].map(a => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]))
      .toEqual([['Accueil', '#accueil', null], ['Dossiers', '#dossiers', null], ['Dossier 2026-001', null, 'page']]);
    expect([...container.querySelectorAll('.fr-table th')].map(e => e.textContent)).toEqual(['Nº', 'Pièce', 'État']);
    expect([...container.querySelectorAll('.fr-table tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent)))
      .toEqual([['1', 'Pièce d’identité', 'Reçue'], ['2', 'Justificatif de domicile', 'Attendue'], ['3', 'Demandeur', 'Ada']]);
  });

  test('clic sur un Bouton DSFR du groupe : enveloppe `action` avec le bon sourceComponentId et le context résolu', async () => {
    const {container, sortants} = await monter();
    fireEvent.click(bouton(container, 'Valider'));
    expect(sortants).toHaveLength(1);
    expect(sortants[0].action.timestamp).toMatch(/^\d{4}-\d\d-\d\dT/);
    expect(sansHorodatage(sortants[0])).toEqual({
      version: '1.0',
      action: {name: 'valider', surfaceId: 'ecran', sourceComponentId: 'b_valider', context: {nom: 'Ada', fixe: 7}},
    });
    console.log('ENVELOPPE (bouton du groupe, parade ii) :', JSON.stringify(sortants[0]));
  });

  test('la saisie dans le champ DSFR écrit dans le modèle de données ; le clic suivant porte la valeur saisie', async () => {
    const {container, sortants, moteur} = await monter();
    const champ = container.querySelector<HTMLInputElement>('.fr-grid-row .fr-input')!;
    expect(champ.value).toBe('Ada'); // modèle → champ
    fireEvent.change(champ, {target: {value: 'Grace'}});
    expect(moteur.getSurface('ecran')!.dataModel.get('/nom')).toBe('Grace'); // champ → modèle
    expect(champ.value).toBe('Grace');
    expect(container.querySelectorAll('.fr-table tbody tr')[2].lastElementChild!.textContent).toBe('Grace'); // autre composant lié
    fireEvent.click(bouton(container, 'Bouton seul'));
    fireEvent.click(bouton(container, 'Valider'));
    expect(sortants.map(sansHorodatage)).toEqual([
      {version: '1.0', action: {name: 'seul', surfaceId: 'ecran', sourceComponentId: 'seul', context: {nom: 'Grace'}}},
      {version: '1.0', action: {name: 'valider', surfaceId: 'ecran', sourceComponentId: 'b_valider', context: {nom: 'Grace', fixe: 7}}},
    ]);
  });

  test('variante « enveloppe » (i) du groupe : même enveloppe au clic', async () => {
    const {container, sortants} = await monter([catalogueVariantes]);
    expect(container.querySelector('ul.fr-btns-group > li > [style*="contents"] > button.fr-btn')).not.toBeNull();
    fireEvent.click(bouton(container, 'Valider'));
    expect(sansHorodatage(sortants[0]).action).toEqual({name: 'valider', surfaceId: 'ecran', sourceComponentId: 'b_valider', context: {nom: 'Ada', fixe: 7}});
  });
});
