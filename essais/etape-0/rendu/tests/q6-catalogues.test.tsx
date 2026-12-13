// Question 6 : deux catalogues, deux jeux de composants React pour la même liste de composants.
import {describe, test, expect} from 'vitest';
import {catalogueNeutre} from '../src/catalogue-neutre';
import {catalogueNeutreB, ID_CATALOGUE_NEUTRE_B as CAT_B} from '../src/catalogue-neutre-b';
import {CAT, STRICT, ecran, maj, moteur, monter, injecter, etat} from './aide';

const journal = (titre: string, objet: unknown) => console.log(`${titre} : ${JSON.stringify(objet)}`);
const liste = (ecran()[1] as any).updateComponents.components; // la liste de composants, telle quelle

describe('Q6 — catalogues interchangeables', () => {
  test('un moteur, deux catalogues : la MÊME liste rendue par deux jeux de composants React', async () => {
    const p = moteur({validationConfig: STRICT}, [catalogueNeutre, catalogueNeutreB]);
    const {container} = await monter(p);
    await injecter(p, [...ecran('a', CAT), ...ecran('b', CAT_B)]);
    const a = container.querySelector('[data-surface="a"]')!;
    const b = container.querySelector('[data-surface="b"]')!;
    expect(etat(p, 'a')).toEqual(etat(p, 'b')); // même description
    expect(a.querySelector('main h1')!.textContent).toBe('Inscription'); // jeu A
    expect(a.querySelector('button')!.textContent).toBe('Envoyer');
    expect(b.querySelector('section.jeu-b header')!.textContent).toBe('Inscription'); // jeu B
    expect(b.querySelector('a[role=button]')!.textContent).toBe('→ Envoyer');
    expect(b.querySelector('textarea')!.value).toBe('Ada');
    expect(b.querySelector('main')).toBeNull();
  });

  test('changer le catalogue d’une surface EXISTANTE : aucun message ne le fait ; createSurface en double est refusé', () => {
    const p = moteur({validationConfig: STRICT}, [catalogueNeutre, catalogueNeutreB]);
    p.processMessages(ecran('a', CAT) as never);
    const e = p.processMessagesWithErrors([{version: '1.0', createSurface: {surfaceId: 'a', catalogId: CAT_B}}]);
    expect(e[0].error.message).toBe('Surface a already exists.');
    expect(p.getSurface('a')!.defaultCatalog!.id).toBe(CAT);
  });

  test('voie 1 — supprimer puis recréer la surface avec l’autre catalogue et la même liste', async () => {
    const p = moteur({validationConfig: STRICT}, [catalogueNeutre, catalogueNeutreB]);
    const {container} = await monter(p);
    await injecter(p, ecran('a', CAT));
    const donnees = p.getSurface('a')!.dataModel.get('/');
    await injecter(p, [
      {version: '1.0', deleteSurface: {surfaceId: 'a'}},
      {version: '1.0', createSurface: {surfaceId: 'a', catalogId: CAT_B, components: liste, dataModel: donnees}},
    ]);
    expect(container.querySelector('main')).toBeNull();
    expect(container.querySelector('section.jeu-b blockquote')!.textContent).toBe('Bonjour');
    expect(p.getSurface('a')!.defaultCatalog!.id).toBe(CAT_B);
  });

  test('voie 2 — `@catalogId` par composant : la surface reste, les composants changent de jeu un par un', async () => {
    const p = moteur({validationConfig: STRICT}, [catalogueNeutre, catalogueNeutreB]);
    const {container} = await monter(p);
    await injecter(p, ecran('a', CAT));
    const input = container.querySelector('input')!;
    // Un seul composant passe au jeu B ; les autres restent au jeu A, non remontés.
    await injecter(p, maj([{id: 'b1', '@catalogId': CAT_B, component: 'Bouton', libelle: 'Envoyer', action: {event: {name: 'envoyer'}}}], 'a'));
    expect(container.querySelector('a[role=button]')!.textContent).toBe('→ Envoyer');
    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('input')).toBe(input);
    // Tous les composants passent au jeu B, surface et données conservées.
    await injecter(p, maj(liste.map((c: object) => ({...c, '@catalogId': CAT_B})), 'a'));
    expect(container.querySelector('main')).toBeNull();
    expect(container.querySelector('section.jeu-b textarea')).not.toBeNull();
    expect(p.getSurface('a')!.defaultCatalog!.id).toBe(CAT); // le catalogue par défaut de la surface, lui, ne change pas
    journal('COMPOSANTS APRÈS BASCULE', [...p.getSurface('a')!.componentsModel.values].map(c => [c.id, c.type, c.catalog.id]));
  });

  test('voie 3 — même identifiant de catalogue, deux moteurs : les messages sont identiques à l’octet près', async () => {
    const jeuBSousIdA = catalogueNeutreB.copyWith({catalogId: CAT});
    const pA = moteur({validationConfig: STRICT}, [catalogueNeutre]);
    const pB = moteur({validationConfig: STRICT}, [jeuBSousIdA]);
    const messages = ecran('a', CAT);
    const rA = await monter(pA);
    await injecter(pA, messages);
    const htmlA = rA.container.innerHTML;
    rA.unmount();
    const rB = await monter(pB);
    await injecter(pB, messages);
    expect(htmlA).toContain('<main');
    expect(rB.container.innerHTML).toContain('<section');
    expect(rB.container.innerHTML).not.toContain('<main');
  });

  test('addCatalog : un catalogue ajouté après coup sert aux surfaces créées ensuite', () => {
    const p = moteur({validationConfig: STRICT}, [catalogueNeutre]);
    expect(p.processMessagesWithErrors(ecran('b', CAT_B))[0].error.code).toBe('CATALOG_NOT_FOUND');
    p.addCatalog(catalogueNeutreB);
    expect(p.processMessagesWithErrors(ecran('b', CAT_B))).toEqual([]);
  });
});
