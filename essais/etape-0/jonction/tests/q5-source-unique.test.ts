// @vitest-environment node
// Question 5 : UNE source pour le catalogue. Contrats Zod (src/contrats.ts) → catalogue.toJson() → fichier JSON →
// chargé par @a2ui/agent (CatalogConfig, RendererState, validatePayload) → validation stricte des MÊMES messages
// que ceux affichés, et génération des consignes (promptSnippet).
// Ce test ÉCRIT les fichiers de sorties/ que relit ensuite scripts/valider-node.mjs (Node seul, sans Vite).
import {describe, test, expect} from 'vitest';
import {writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {A2uiGenerator, CatalogConfig, DirectJsonFormatFactory, RendererState, readRendererCapabilities, validatePayload} from '@a2ui/agent';
import {MessageProcessor, STRICT_VALIDATION} from '@a2ui/web_core';
import {mapErrorToRendererMessage} from '@a2ui/web_core/processing';
import {catalogueContrats, ID_CATALOGUE, INSTRUCTIONS} from '../src/contrats';
import {catalogueDsfr} from '../src/dsfr/catalogue-dsfr';
import {ecran, COMPOSANTS, AJOUT_ONGLET} from '../src/ecran';

const sorties = fileURLToPath(new URL('../sorties/', import.meta.url));
mkdirSync(sorties, {recursive: true});
const chemin = sorties + 'catalogue.json';
const document = catalogueContrats().toJson();
writeFileSync(chemin, JSON.stringify(document, null, 2) + '\n');
writeFileSync(sorties + 'ecran-messages.json', JSON.stringify(ecran(), null, 1) + '\n');

const config = CatalogConfig.fromPath(chemin);
const catalogue = config.catalog;

const surface = (composants: unknown[]) => [{version: '1.0', createSurface: {surfaceId: 'v', catalogId: ID_CATALOGUE, components: composants}}];
const remplacer = (id: string, par: object) => COMPOSANTS.map(c => (c.id === id ? {...c, ...par} : c));
/** Côté Node : validatePayload de @a2ui/agent sur le catalogue relu du JSON. */
const cotéAgent = (messages: unknown[]) => {
  try { validatePayload([catalogue], messages as never); return null; }
  catch (e) { const {error} = mapErrorToRendererMessage(e as Error, {version: '1.0', surfaceId: 'v'}) as any; return {code: error.code, path: error.path, message: error.message}; }
};
/** Côté affichage : le moteur de rendu, sur les contrats Zod d'origine, en validation stricte. */
const cotéMoteur = (messages: unknown[]) => {
  const erreurs = new MessageProcessor([catalogueContrats()], undefined, {validationConfig: STRICT_VALIDATION}).processMessagesWithErrors(messages as never) as any[];
  return erreurs.length ? {code: erreurs[0].error.code, path: erreurs[0].error.path, message: erreurs[0].error.message} : null;
};

const CAS: [string, unknown[], {code: string; path?: string} | null][] = [
  ['écran valide (celui qui est affiché)', ecran('v'), null],
  ['composant inconnu', surface(remplacer('titre', {component: 'Carrousel'})), {code: 'VALIDATION_FAILED', path: '/components/2/component'}],
  ['valeur hors énumération (severite)', surface(remplacer('alerte', {severite: 'grave'})), {code: 'VALIDATION_FAILED', path: '/components/4/severite'}],
  ['nombre hors bornes (largeur 13)', surface(remplacer('col1', {largeur: 13})), {code: 'VALIDATION_FAILED', path: '/components/6/largeur'}],
  ['propriété inconnue', surface(remplacer('titre', {couleur: 'rouge'})), {code: 'VALIDATION_FAILED', path: '/components/2/couleur'}],
  ['propriété obligatoire absente (action)', surface(COMPOSANTS.map(c => (c.id === 'seul' ? {id: 'seul', component: 'Bouton', libelle: 'x'} : c))), {code: 'VALIDATION_FAILED', path: '/components/14/action'}],
  ['parent non permis (Onglet hors d’Onglets)', surface([{id: 'root', component: 'Page', enfants: ['o']}, {id: 'o', component: 'Onglet', libelle: 'x', enfants: []}]), {code: 'UNALLOWED_PARENT', path: '/components/1'}],
  ['enfant non permis (Texte dans une Grille)', surface([{id: 'root', component: 'Page', enfants: ['g']}, {id: 'g', component: 'Grille', enfants: ['t']}, {id: 't', component: 'Texte', texte: 'x'}]), {code: 'UNALLOWED_CHILD', path: '/components/1/enfants/0'}],
  ['racine qui n’est pas une Page', surface([{id: 'root', component: 'Texte', texte: 'x'}]), null as never],
];

describe('Q5 — une seule source pour le catalogue', () => {
  test('toJson() : 15 composants, instructions, descriptions françaises, parents et enfants permis', () => {
    const d = document as any;
    expect(d.catalogId).toBe(ID_CATALOGUE);
    expect(d.instructions).toBe(INSTRUCTIONS);
    expect(Object.keys(d.components)).toHaveLength(15);
    // Description d'une propriété, et description du composant (celle-ci n'est écrite que grâce à `spec(…, {mixins})`).
    expect(d.components.Colonne.allOf[1].properties.largeur).toEqual({type: 'integer', minimum: 1, maximum: 12, description: 'Largeur en douzièmes de la rangée (1 à 12).'});
    expect(d.components.Onglets.description).toBe('Groupe d’onglets. Ne contient que des Onglet.');
    expect(d.components.Onglets.allowedChildren).toEqual(['Onglet']);
    expect(d.components.Onglet.allowedParents).toEqual(['Onglets']);
    expect(d.components.Page.allowedParents).toEqual(['Surface']);
    console.log('CATALOGUE.JSON :', JSON.stringify(d).length, 'caractères ; clés :', Object.keys(d).join(', '));
    console.log('Colonne =', JSON.stringify(d.components.Colonne));
  });

  test('le catalogue avec rendus React (celui qui affiche) sérialise le MÊME document que les contrats seuls', () => {
    expect(catalogueDsfr.toJson()).toEqual(document);
  });

  test('relu par @a2ui/agent : même identifiant, même version, mêmes composants', () => {
    expect(catalogue.id).toBe(ID_CATALOGUE);
    expect(String(catalogue.protocolVersion)).toBe('1.0');
    expect([...catalogue.components.keys()]).toEqual(Object.keys((document as any).components));
    expect(catalogue.instructions).toBe(INSTRUCTIONS);
  });

  test.each(CAS.slice(0, 8))('validation identique des deux côtés — %s', (nom, messages, attendu) => {
    const agent = cotéAgent(messages);
    const moteur = cotéMoteur(messages);
    console.log(`CAS « ${nom} »\n   agent (JSON relu) : ${JSON.stringify(agent)}\n   moteur (Zod)      : ${JSON.stringify(moteur)}`);
    if (attendu === null) { expect(agent).toBeNull(); expect(moteur).toBeNull(); return; }
    expect(agent).toMatchObject(attendu);
    expect(moteur).toMatchObject(attendu);
  });

  test('racine qui n’est pas une Page : constat (aucune règle ne l’impose sans allowedParents sur chaque composant)', () => {
    const [nom, messages] = CAS[8];
    console.log(`CAS « ${nom} » agent : ${JSON.stringify(cotéAgent(messages))} ; moteur : ${JSON.stringify(cotéMoteur(messages))}`);
    expect(cotéAgent(messages)).toEqual(cotéMoteur(messages));
  });

  test('RendererState : applique l’écran, puis l’ajout d’onglet ; un refus laisse l’état intact', () => {
    const etat = new RendererState([catalogue]);
    etat.commit(ecran('e') as never);
    etat.commit(AJOUT_ONGLET.map(m => ({...m, updateComponents: {...m.updateComponents, surfaceId: 'e'}})) as never);
    const s = etat.getSurface('e')!;
    expect(s.componentsModel.get('onglets')!.properties.enfants).toEqual(['o1', 'o2', 'o3']);
    expect(() => etat.commit([{version: '1.0', updateComponents: {surfaceId: 'e', components: [{id: 'alerte', component: 'Alerte', severite: 'grave', titre: 'x'}]}}] as never)).toThrow();
    expect(s.componentsModel.get('alerte')!.properties.severite).toBe('info');
    expect(s.dataModel.get('/nom')).toBe('Ada');
  });

  test('promptSnippet se génère (Express et JSON direct) et contient instructions et descriptions françaises', () => {
    const capacites = readRendererCapabilities({a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: [catalogue.id]}}})!;
    const generateur = new A2uiGenerator([config]);
    const express = generateur.createProcessor(capacites).promptSnippet;
    const direct = generateur.createProcessor(capacites, new DirectJsonFormatFactory()).promptSnippet;
    writeFileSync(sorties + 'consignes-express.txt', express);
    writeFileSync(sorties + 'consignes-json-direct.txt', direct);
    const presence = (t: string) => ({
      instructions: t.includes(INSTRUCTIONS),
      descriptionComposant: t.includes('Rangée de 12 unités de large, avec gouttières.'),
      descriptionPropriete: t.includes('Largeur en douzièmes de la rangée (1 à 12).'),
      enumeration: t.includes('avertissement'),
      nomsDesComposants: ['Page', 'Grille', 'Colonne', 'GroupeBoutons', 'ChampSaisie', 'Onglets', 'FilAriane', 'Libre'].every(n => t.includes(n)),
    });
    console.log('CONSIGNES Express     :', express.length, 'caractères', JSON.stringify(presence(express)));
    console.log('CONSIGNES JSON direct :', direct.length, 'caractères', JSON.stringify(presence(direct)));
    const tout = {instructions: true, descriptionComposant: true, descriptionPropriete: true, enumeration: true, nomsDesComposants: true};
    expect(presence(direct)).toEqual(tout);
    expect(presence(express)).toEqual(tout);
  });
});
