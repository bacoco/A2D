// Question 2 : l'élément hôte, et les voies par lesquelles un parent lit les propriétés de ses enfants.
import {describe, test, expect} from 'vitest';
import {z} from 'zod';
import {fireEvent} from '@testing-library/react';
import {Catalog, isComponentNode, peekValue, ResolvedBinding} from '@a2ui/web_core';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation, createBinderlessComponentImplementation, useA2uiSurface, useSignalValue,
  type ReactComponentImplementation} from '@a2ui/react';
import * as C from '../src/contrats';
import {Page, Bouton, Texte} from '../src/dsfr/catalogue-dsfr';
import {monter, injecter, hotes, sansHorodatage, bouton} from './aide';

const ID = C.ID_CATALOGUE;
const creer = (composants: unknown[], donnees = {}) => [{version: '1.0', createSurface: {surfaceId: 's', catalogId: ID, components: composants, dataModel: donnees}}];
const GROUPE = [
  {id: 'root', component: 'Page', enfants: ['g']},
  {id: 'g', component: 'GroupeBoutons', enfants: ['b1', 'b2']},
  {id: 'b1', component: 'Bouton', libelle: 'Valider', priorite: 'primaire', action: {event: {name: 'valider', context: {nom: {'@path': '/nom'}}}}},
  {id: 'b2', component: 'Bouton', libelle: {'@path': '/lib'}, action: {event: {name: 'x'}}},
];

describe('Q2 — élément hôte et lecture des enfants', () => {
  test('les deux fabriques du paquet rendent dans un élément hôte ; aucune option ne le retire', async () => {
    const Sans = createBinderlessComponentImplementation(C.TexteApi, ({context}) => <p>{String(context.componentModel.properties.texte)}</p>);
    const cat = new Catalog(ID, '1.0', [Page, Sans], []);
    const {container} = await monter([cat], creer([{id: 'root', component: 'Page', enfants: ['t']}, {id: 't', component: 'Texte', texte: 'x'}]));
    expect(container.querySelector('main > p')).toBeNull();
    const hote = container.querySelector('main')!.firstElementChild!;
    expect(hote.tagName.toLowerCase()).toMatch(/^a2ui-react-texte/);
    expect((hote as HTMLElement).style.display).toBe('contents');
    expect(hote.firstElementChild!.tagName).toBe('P');
    // Lu dans le code du paquet (chunk-PEOFACEO.js, WebComponentNode) : l'hôte est créé sans condition.
  });

  test('voie « fabrique » : le parent ne reçoit que des jetons opaques', async () => {
    let recu: unknown;
    const Groupe = createComponentImplementation(C.GroupeBoutonsApi, ({props}) => { recu = props.enfants; return <ul />; });
    await monter([new Catalog(ID, '1.0', [Page, Bouton, Groupe], [])], creer(GROUPE, {nom: 'Ada', lib: 'Lié'}));
    expect(recu).toEqual([expect.stringMatching(/^a2ui-n\d+$/), expect.stringMatching(/^a2ui-n\d+$/)]);
    expect(recu).not.toContain('b1');
  });

  test('voie « nœud » (view) : enfants = ComponentNode aux propriétés RÉSOLUES ; l’action reste celle de l’enfant', async () => {
    let vu: any;
    const base = createComponentImplementation(C.GroupeBoutonsApi, () => null);
    const Groupe: ReactComponentImplementation = {...base, view: ({node}) => {
      const enfants = (useSignalValue(node.props).enfants as unknown[]).filter(isComponentNode);
      vu = enfants.map(n => ({id: n.componentId, type: n.type, jeton: n.id, props: peekValue(n.props)}));
      return <ul>{enfants.map(n => {
        const p = peekValue(n.props) as any;
        return <li key={n.id}><button onClick={() => p.action()}>{p.libelle.value}</button></li>;
      })}</ul>;
    }};
    const {container, sortants, moteur} = await monter([new Catalog(ID, '1.0', [Page, Bouton, Groupe], [])], creer(GROUPE, {nom: 'Ada', lib: 'Lié'}));
    expect(vu.map((e: any) => [e.id, e.type])).toEqual([['b1', 'Bouton'], ['b2', 'Bouton']]);
    expect(vu[0].props.libelle).toBeInstanceOf(ResolvedBinding); // même un littéral arrive enveloppé : lire `.value`
    expect(vu[1].props.libelle.value).toBe('Lié'); // valeur liée déjà résolue
    expect(vu[0].props.priorite).toBe('primaire'); // valeur statique : telle quelle
    expect(typeof vu[0].props.action).toBe('function');
    fireEvent.click(bouton(container, 'Valider'));
    expect(sansHorodatage(sortants[0])).toEqual({version: '1.0', action: {name: 'valider', surfaceId: 's', sourceComponentId: 'b1', context: {nom: 'Ada'}}});
    // L'enfant n'est PAS rendu par buildChild : il n'a pas d'élément hôte, et pourtant il reste dans le modèle.
    expect(hotes(container).some(t => t.startsWith('a2ui-react-bouton'))).toBe(false);
    expect(moteur.getSurface('s')!.componentsModel.has('b1')).toBe(true);
  });

  test('voie « modèle » (context, marqué déprécié) : propriétés BRUTES ; l’action partirait au nom du PARENT', async () => {
    let brut: any;
    const Groupe = createComponentImplementation(C.GroupeBoutonsApi, ({context}) => {
      const surface = useA2uiSurface()!;
      const ids = context.componentModel.properties.enfants as string[];
      brut = ids.map(id => ({id, ...surface.componentsModel.get(id)!.properties}));
      return <ul>{brut.map((b: any) => <li key={b.id}><button onClick={() => context.dispatchAction(b.action)}>{String(b.libelle?.['@path'] ?? b.libelle)}</button></li>)}</ul>;
    });
    const {container, sortants} = await monter([new Catalog(ID, '1.0', [Page, Bouton, Groupe], [])], creer(GROUPE, {nom: 'Ada', lib: 'Lié'}));
    expect(brut[1].libelle).toEqual({'@path': '/lib'}); // non résolu : au parent de résoudre
    expect(brut[0].action).toEqual({event: {name: 'valider', context: {nom: {'@path': '/nom'}}}});
    fireEvent.click(bouton(container, 'Valider'));
    await Promise.resolve();
    console.log('VOIE MODÈLE, enveloppe :', JSON.stringify(sansHorodatage(sortants[0])));
    expect(sortants[0].action.sourceComponentId).toBe('g'); // le groupe, pas le bouton b1
  });

  test('contrat « à plat » : une liste d’objets portant chacun largeur + ChildList est résolue par la fabrique seule', async () => {
    const GrilleAPlatApi = {
      name: 'GrilleAPlat',
      schema: z.object({colonnes: z.array(z.object({largeur: z.number().int().min(1).max(12), enfants: CommonSchemas.ChildList}).strict())}).strict(),
    };
    const GrilleAPlat = createComponentImplementation(GrilleAPlatApi, ({props, buildChild}) => (
      <div className="fr-grid-row fr-grid-row--gutters">
        {props.colonnes.map((c, i) => <div key={i} className={`fr-col-${c.largeur}`}>{(c.enfants as string[]).map(e => buildChild(e))}</div>)}
      </div>
    ));
    const cat = new Catalog(ID, '1.0', [Page, Texte, GrilleAPlat], []);
    const {container, sortants} = await monter([cat], creer([
      {id: 'root', component: 'Page', enfants: ['g']},
      {id: 'g', component: 'GrilleAPlat', colonnes: [{largeur: 4, enfants: ['t1']}, {largeur: 8, enfants: ['t2']}]},
      {id: 't1', component: 'Texte', texte: 'gauche'}, {id: 't2', component: 'Texte', texte: 'droite'},
    ]));
    expect(sortants).toEqual([]);
    const colonnes = [...container.querySelectorAll('.fr-grid-row > [class^="fr-col-"]')]; // enfant DIRECT : la règle du DSFR s'applique
    expect(colonnes.map(c => [c.className, c.textContent])).toEqual([['fr-col-4', 'gauche'], ['fr-col-8', 'droite']]);
    // Le catalogue sérialisé garde la forme ; les enfants imbriqués sont bien vus comme des références de composants.
    expect(cat.componentRefMap).toBeDefined();
    const refuse = cat && (await monter([cat], null));
    await injecter(refuse.moteur, creer([
      {id: 'root', component: 'Page', enfants: ['g']},
      {id: 'g', component: 'GrilleAPlat', colonnes: [{largeur: 4, enfants: ['absent']}]},
    ]));
    console.log('À PLAT, enfant imbriqué absent :', JSON.stringify(refuse.sortants.map(s => s.error && [s.error.code, s.error.message])));
    expect(refuse.sortants[0]?.error.code).toBe('INTEGRITY_ERROR');
  });
});
