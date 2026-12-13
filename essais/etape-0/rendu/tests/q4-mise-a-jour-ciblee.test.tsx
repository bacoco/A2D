// Question 4 : remplacer UN composant par son id laisse les autres intacts.
import {describe, test, expect} from 'vitest';
import {useEffect, useState} from 'react';
import {fireEvent} from '@testing-library/react';
import {Catalog} from '@a2ui/web_core';
import {createComponentImplementation} from '@a2ui/react';
import {Page, Texte, Bouton, ChampSaisieApi} from '../src/catalogue-neutre';
import {CAT, STRICT, maj, moteur, monter, injecter, etat} from './aide';

// Même contrat ChampSaisie, rendu instrumenté : compte montages, démontages et rendus.
const compte = {montages: 0, demontages: 0, rendus: 0};
const ChampTemoin = createComponentImplementation(ChampSaisieApi, ({props}) => {
  const [local, setLocal] = useState('');
  compte.rendus++;
  useEffect(() => {
    compte.montages++;
    return () => void compte.demontages++;
  }, []);
  return <label><span>{props.libelle}</span><input value={local} onChange={e => setLocal(e.target.value)} /></label>;
});
const catalogue = new Catalog(CAT, '1.0', [Page, Texte, Bouton, ChampTemoin], []);

const ecran = [
  {version: '1.0', createSurface: {surfaceId: 's', catalogId: CAT}},
  {version: '1.0', updateComponents: {surfaceId: 's', components: [
    {id: 'root', component: 'Page', enfants: ['t1', 'c1', 't2']},
    {id: 't1', component: 'Texte', texte: 'avant'},
    {id: 'c1', component: 'ChampSaisie', libelle: 'Nom'}, // pas de liaison : état local React
    {id: 't2', component: 'Texte', texte: {'@path': '/pied'}},
  ]}},
  {version: '1.0', updateDataModel: {surfaceId: 's', path: '/', value: {pied: 'pied 1'}}},
];

async function preparer() {
  Object.assign(compte, {montages: 0, demontages: 0, rendus: 0});
  const p = moteur({validationConfig: {...STRICT, allowOrphanComponents: true}}, [catalogue]);
  const r = await monter(p);
  await injecter(p, ecran);
  const input = r.container.querySelector('input')!;
  input.focus();
  fireEvent.change(input, {target: {value: 'saisie en cours'}});
  return {p, ...r, input, rendusAvant: compte.rendus};
}

/** Observe les mutations du DOM pendant `fn` et rend les éléments touchés. */
async function mutationsPendant(racine: Element, fn: () => Promise<void>) {
  const vues: MutationRecord[] = [];
  const obs = new MutationObserver(m => void vues.push(...m));
  obs.observe(racine, {subtree: true, childList: true, characterData: true, attributes: true});
  await fn();
  vues.push(...obs.takeRecords());
  obs.disconnect();
  return vues;
}

describe('Q4 — mise à jour ciblée', () => {
  test('remplacer t1 seul : le champ voisin n’est ni remonté ni rendu de nouveau, sa saisie reste', async () => {
    const {p, container, input, rendusAvant} = await preparer();
    const hoteT1 = container.querySelector('a2ui-react-texte')!;
    const hoteT2 = container.querySelectorAll('a2ui-react-texte')[1];

    const mutations = await mutationsPendant(container, () => injecter(p, maj([{id: 't1', component: 'Texte', texte: 'après'}])));

    expect(container.querySelector('p')!.textContent).toBe('après');
    // Le voisin : même nœud du DOM, même saisie, même focus, aucun remontage, aucun nouveau rendu.
    expect(container.querySelector('input')).toBe(input);
    expect(input.value).toBe('saisie en cours');
    expect(document.activeElement).toBe(input);
    expect(compte).toMatchObject({montages: 1, demontages: 0});
    expect(compte.rendus).toBe(rendusAvant);
    // Toutes les mutations du DOM sont DANS l'hôte de t1 ; l'hôte lui-même est conservé.
    expect(mutations.length).toBeGreaterThan(0);
    for (const m of mutations) expect(hoteT1.contains(m.target)).toBe(true);
    expect(container.querySelector('a2ui-react-texte')).toBe(hoteT1);
    expect(container.querySelectorAll('a2ui-react-texte')[1]).toBe(hoteT2);
    console.log('MUTATIONS (remplacement de t1) :', mutations.map(m => `${m.type} dans <${(m.target.parentElement ?? (m.target as Element)).tagName.toLowerCase()}>`).join(' ; '));
    // Le modèle : seul t1 a changé.
    expect(etat(p)).toEqual([
      {id: 'root', type: 'Page', enfants: ['t1', 'c1', 't2']},
      {id: 't1', type: 'Texte', texte: 'après'},
      {id: 'c1', type: 'ChampSaisie', libelle: 'Nom'},
      {id: 't2', type: 'Texte', texte: {'@path': '/pied'}},
    ]);
  });

  test('updateDataModel sur un chemin : seul le composant lié change', async () => {
    const {p, container, input, rendusAvant} = await preparer();
    const hoteT2 = container.querySelectorAll('a2ui-react-texte')[1];
    const mutations = await mutationsPendant(container, () => injecter(p, [{version: '1.0', updateDataModel: {surfaceId: 's', path: '/pied', value: 'pied 2'}}]));
    expect(container.querySelectorAll('p')[1].textContent).toBe('pied 2');
    for (const m of mutations) expect(hoteT2.contains(m.target)).toBe(true);
    expect(input.value).toBe('saisie en cours');
    expect(compte.rendus).toBe(rendusAvant);
  });

  test('remplacer le champ LUI-MÊME (même type) : propriétés mises à jour, état local conservé', async () => {
    const {p, container, input} = await preparer();
    await injecter(p, maj([{id: 'c1', component: 'ChampSaisie', libelle: 'Nom de famille'}]));
    expect(container.querySelector('label span')!.textContent).toBe('Nom de famille');
    expect(container.querySelector('input')).toBe(input);
    expect(input.value).toBe('saisie en cours');
    expect(compte).toMatchObject({montages: 1, demontages: 0});
  });

  test('changer le TYPE d’un id : le composant est recréé (remontage attendu)', async () => {
    const {p, container} = await preparer();
    await injecter(p, maj([{id: 'c1', component: 'Texte', texte: 'devenu un texte'}]));
    expect(container.querySelector('input')).toBeNull();
    expect(compte.demontages).toBe(1);
  });

  test('ajouter un enfant : parent + nouveau composant dans le même message ; les voisins restent', async () => {
    const {p, container, input} = await preparer();
    await injecter(p, maj([
      {id: 'root', component: 'Page', enfants: ['t1', 'c1', 't3', 't2']},
      {id: 't3', component: 'Texte', texte: 'inséré'},
    ]));
    expect([...container.querySelectorAll('p')].map(e => e.textContent)).toEqual(['avant', 'inséré', 'pied 1']);
    expect(container.querySelector('input')).toBe(input);
    expect(input.value).toBe('saisie en cours');
    expect(compte).toMatchObject({montages: 1, demontages: 0});
  });

  test('déplacer : réordonner la liste du parent ne remonte pas le champ', async () => {
    const {p, container, input} = await preparer();
    await injecter(p, maj([{id: 'root', component: 'Page', enfants: ['c1', 't2', 't1']}]));
    expect([...container.querySelectorAll('p')].map(e => e.textContent)).toEqual(['pied 1', 'avant']);
    expect(container.querySelector('input')).toBe(input);
    expect(input.value).toBe('saisie en cours');
    expect(compte).toMatchObject({montages: 1, demontages: 0});
  });

  test('retirer : on l’ôte de la liste du parent ; il sort du DOM mais RESTE dans le modèle (orphelin)', async () => {
    const {p, container, input} = await preparer();
    await injecter(p, maj([{id: 'root', component: 'Page', enfants: ['t1', 'c1']}]));
    expect(container.querySelectorAll('p')).toHaveLength(1);
    expect(input.value).toBe('saisie en cours');
    expect(etat(p).map(c => c.id)).toContain('t2'); // aucun message ne supprime un composant
  });

  test('la mise à jour est un REMPLACEMENT complet : sans `component` ou sans propriété requise, elle est refusée', async () => {
    const {p} = await preparer();
    const sansType = p.processMessagesWithErrors(maj([{id: 't1', texte: 'x'}]));
    const sansTexte = p.processMessagesWithErrors(maj([{id: 't1', component: 'Texte'}]));
    expect(sansType[0].error).toMatchObject({code: 'VALIDATION_FAILED', path: '/components/0/component'});
    expect(sansTexte[0].error).toMatchObject({code: 'VALIDATION_FAILED', path: '/components/0/texte'});
    expect(etat(p).find(c => c.id === 't1')).toMatchObject({texte: 'avant'});
  });
});
