// Question 5 : composant inconnu, propriété invalide, parent non permis ; format du catalogue.
import {describe, test, expect} from 'vitest';
import {z} from 'zod';
import {Catalog, MessageProcessor, A2uiValidationError} from '@a2ui/web_core';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {catalogueNeutre, INSTRUCTIONS_NEUTRE} from '../src/catalogue-neutre';
import {CAT, STRICT, ecran, maj, moteur, monter, injecter, etat} from './aide';

const journal = (titre: string, objet: unknown) => console.log(`${titre} : ${JSON.stringify(objet)}`);

describe('Q5 — où et sous quelle forme sortent les erreurs', () => {
  test('propriété invalide : les quatre canaux, et l’état reste intact', async () => {
    const parGestionnaire: any[] = [];
    const parSurface: any[] = [];
    const parEnveloppe: any[] = [];
    const mauvais = maj([{id: 't1', component: 'Texte', texte: 42, couleur: 'rouge'}]);

    // a) processMessages LÈVE une exception typée.
    const p1 = moteur({validationConfig: STRICT});
    p1.processMessages(ecran() as never);
    let exception: any;
    try { p1.processMessages(mauvais as never); } catch (e) { exception = e; }
    expect(exception).toBeInstanceOf(A2uiValidationError);
    expect(exception.code).toBe('VALIDATION_ERROR'); // code INTERNE, pas celui du protocole
    expect(exception.path).toBe('/components/0');
    expect(exception.details.map((d: any) => d.path)).toEqual(['/texte', '/couleur']);
    journal('EXCEPTION', {code: exception.code, path: exception.path, message: exception.message, details: exception.details});

    // b) processMessagesWithErrors REND les enveloppes `error` du protocole, sans lever.
    const p2 = moteur({validationConfig: STRICT, errorHandler: e => void parGestionnaire.push(e),
      outboundListener: m => void parEnveloppe.push(m), unifiedOutbound: true});
    p2.onSurfaceCreated(s => s.onError.subscribe(e => void parSurface.push(e)));
    p2.processMessages(ecran() as never);
    const rendues = p2.processMessagesWithErrors(mauvais);
    expect(rendues).toHaveLength(1);
    expect(rendues[0]).toMatchObject({version: '1.0', error: {code: 'VALIDATION_FAILED', surfaceId: 's', path: '/components/0'}});
    expect(rendues[0].error.message).toContain("Unrecognized key(s) in object: 'couleur'");
    journal('ENVELOPPE ERREUR', rendues[0]);
    // c) errorHandler et d) outboundListener (unifiedOutbound) reçoivent la même enveloppe.
    expect(parGestionnaire).toEqual(rendues);
    expect(parEnveloppe).toEqual(rendues);
    // e) surface.onError : même code, avec le détail champ par champ.
    expect(parSurface[0]).toMatchObject({code: 'VALIDATION_FAILED', surfaceId: 's'});
    expect((parSurface[0].details as any[]).map(d => d.path)).toEqual(['/texte', '/couleur']);
    journal('SURFACE.onError', parSurface[0]);
    // L'état n'a pas bougé.
    expect(etat(p2).find(c => c.id === 't1')).toMatchObject({texte: {'@path': '/message'}});
  });

  test('reportErrorsOnly : processMessages ne lève plus, l’erreur va au gestionnaire', () => {
    const vues: any[] = [];
    const p = moteur({validationConfig: STRICT, reportErrorsOnly: true, errorHandler: e => void vues.push(e)});
    p.processMessages(ecran() as never);
    expect(() => p.processMessages(maj([{id: 't1', component: 'Texte', texte: 42}]) as never)).not.toThrow();
    expect(vues[0].error.code).toBe('VALIDATION_FAILED');
  });

  test('composant inconnu : refusé SEULEMENT si la validation stricte est demandée', async () => {
    const inconnu = maj([{id: 'root', component: 'Carrousel', images: []}]);
    const strict = moteur({validationConfig: STRICT});
    strict.processMessages(ecran() as never);
    const e = strict.processMessagesWithErrors(inconnu);
    expect(e[0].error).toMatchObject({code: 'VALIDATION_FAILED', path: '/components/0/component'});
    expect(e[0].error.message).toContain("Unknown component type 'Carrousel'");
    journal('INCONNU (strict)', e[0]);

    // Sans validationConfig : le message est ACCEPTÉ ; le rendu n'affiche rien et le dit sur surface.onError.
    const laxiste = moteur();
    const parSurface: any[] = [];
    laxiste.onSurfaceCreated(s => s.onError.subscribe(x => void parSurface.push(x)));
    const {container} = await monter(laxiste);
    await injecter(laxiste, ecran());
    expect(laxiste.processMessagesWithErrors(inconnu)).toEqual([]);
    await injecter(laxiste, []);
    expect(container.querySelector('main')).toBeNull();
    journal('INCONNU (sans validationConfig) surface.onError', parSurface);
    expect(parSurface[0]).toMatchObject({code: 'UNKNOWN_COMPONENT_TYPE', surfaceId: 's'}); // code propre au rendu
  });

  test('un lot updateComponents est atomique : un composant fautif annule tout le message', () => {
    const p = moteur({validationConfig: STRICT});
    p.processMessages(ecran() as never);
    const e = p.processMessagesWithErrors(maj([
      {id: 't1', component: 'Texte', texte: 'bon'},
      {id: 'b1', component: 'Bouton', libelle: 'sans action'},
    ]));
    expect(e[0].error).toMatchObject({code: 'VALIDATION_FAILED', path: '/components/1/action'});
    expect(etat(p).find(c => c.id === 't1')).toMatchObject({texte: {'@path': '/message'}}); // « bon » n'a PAS été appliqué
  });

  test('intégrité (mode strict) : référence pendante, orphelin, surface inconnue ou en double', () => {
    const p = moteur({validationConfig: STRICT});
    p.processMessages(ecran() as never);
    const code = (m: unknown) => p.processMessagesWithErrors(m).map(x => `${x.error.code}: ${x.error.message}`);
    const r = {
      pendante: code(maj([{id: 'root', component: 'Page', enfants: ['t1', 'absent']}])),
      orphelin: code(maj([{id: 'root', component: 'Page', enfants: ['t1']}])),
      surfaceInconnue: code(maj([{id: 't1', component: 'Texte', texte: 'x'}], 'nulle-part')),
      surfaceEnDouble: code([{version: '1.0', createSurface: {surfaceId: 's', catalogId: CAT}}]),
      catalogueInconnu: code([{version: '1.0', createSurface: {surfaceId: 'z', catalogId: 'https://ailleurs/c.json'}}]),
    };
    journal('INTÉGRITÉ', r);
    expect(r.pendante[0]).toMatch(/^INTEGRITY_ERROR: .*non-existent component 'absent'/);
    expect(r.orphelin[0]).toMatch(/^INTEGRITY_ERROR: Component '(c1|b1)' is not reachable from 'root'/);
    expect(r.surfaceInconnue[0]).toMatch(/^INTEGRITY_ERROR: Surface not found/);
    expect(r.surfaceEnDouble[0]).toMatch(/^INTEGRITY_ERROR: Surface s already exists/);
    expect(r.catalogueInconnu[0]).toMatch(/^CATALOG_NOT_FOUND/);
  });
});

describe('Q5 — allowedParents / allowedChildren', () => {
  // Catalogue de contrats seuls (aucun React) : le moteur valide sans rien afficher.
  const enfants = z.object({enfants: CommonSchemas.ChildList}).strict();
  const cat = new Catalog('urn:test:parents', '1.0', [
    {name: 'Racine', schema: enfants},
    {name: 'Bloc', schema: enfants, allowedChildren: ['Feuille']},
    {name: 'Feuille', schema: z.object({}).strict(), allowedParents: ['Bloc']},
    {name: 'Libre', schema: z.object({}).strict()},
    {name: 'Seule', schema: z.object({}).strict(), allowedParents: ['Surface']},
  ], []);
  const essai = (components: unknown[], options = {}) => {
    const p = new MessageProcessor([cat], undefined, options);
    p.processMessages([{version: '1.0', createSurface: {surfaceId: 's', catalogId: cat.id}}] as never);
    return p.processMessagesWithErrors(maj(components)).map(e => e.error);
  };

  test('UNALLOWED_PARENT : une Feuille posée hors d’un Bloc', () => {
    const e = essai([{id: 'root', component: 'Racine', enfants: ['f']}, {id: 'f', component: 'Feuille'}]);
    journal('UNALLOWED_PARENT', e);
    expect(e[0]).toMatchObject({code: 'UNALLOWED_PARENT', surfaceId: 's'});
    expect(e[0].path).toMatch(/^\/components\//);
  });
  test('UNALLOWED_CHILD : un Bloc qui reçoit autre chose qu’une Feuille', () => {
    const e = essai([{id: 'root', component: 'Racine', enfants: ['b']}, {id: 'b', component: 'Bloc', enfants: ['l']}, {id: 'l', component: 'Libre'}]);
    journal('UNALLOWED_CHILD', e);
    expect(e[0]).toMatchObject({code: 'UNALLOWED_CHILD', surfaceId: 's', path: '/components/1/enfants/0'});
  });
  test('« Surface » désigne le parent de la racine', () => {
    expect(essai([{id: 'root', component: 'Seule'}])).toEqual([]);
    const e = essai([{id: 'root', component: 'Racine', enfants: ['x']}, {id: 'x', component: 'Seule'}]);
    expect(e[0].code).toBe('UNALLOWED_PARENT');
  });
  test('ces règles s’appliquent même SANS validationConfig', () => {
    const valide = essai([{id: 'root', component: 'Racine', enfants: ['b']}, {id: 'b', component: 'Bloc', enfants: ['f']}, {id: 'f', component: 'Feuille'}]);
    expect(valide).toEqual([]);
    const e = essai([{id: 'root', component: 'Racine', enfants: ['f']}, {id: 'f', component: 'Feuille'}], {});
    expect(e[0].code).toBe('UNALLOWED_PARENT');
  });
});

describe('Q5 — le format de catalogue', () => {
  test('toJson() produit un document de catalogue 1.0 avec instructions, allowedParents, allowedChildren, @checks', () => {
    const doc = catalogueNeutre.toJson() as any;
    expect(doc.catalogId).toBe(CAT);
    expect(doc.protocolVersion).toBe('1.0');
    expect(doc.instructions).toBe(INSTRUCTIONS_NEUTRE);
    expect(doc.components.Page.allowedParents).toEqual(['Surface']);
    expect(doc.components.Page.allowedChildren).toEqual(['Texte', 'Bouton', 'ChampSaisie']);
    expect(doc.components.ChampSaisie.properties['@checks'].items.$ref).toBe('common_types.json#/$defs/CheckRule');
    expect(Object.keys(doc.functions)).toEqual(['required']);
    journal('CATALOGUE (toJson)', doc);
  });

  test('fromJson(toJson()) : un catalogue SANS React valide les mêmes messages (utile côté serveur)', () => {
    const contrats = Catalog.fromJson(catalogueNeutre.toJson());
    expect([...contrats.components.keys()]).toEqual(['Page', 'Texte', 'Bouton', 'ChampSaisie']);
    expect(contrats.instructions).toBe(INSTRUCTIONS_NEUTRE);
    const p = new MessageProcessor([contrats as never], undefined, {validationConfig: STRICT});
    expect(p.processMessagesWithErrors(ecran())).toEqual([]);
    const e = p.processMessagesWithErrors(maj([{id: 'root', component: 'Page', enfants: ['t1', 'c1', 'b1', 'p2']}, {id: 'p2', component: 'Page', enfants: []}]));
    expect(e[0].error.code).toBe('UNALLOWED_CHILD');
    const e2 = p.processMessagesWithErrors(maj([{id: 't1', component: 'Texte', texte: 42}]));
    expect(e2[0].error.code).toBe('VALIDATION_FAILED');
  });

  test('@checks : la règle `required` est évaluée par le moteur et donne validationErrors au composant', async () => {
    const p = moteur({validationConfig: STRICT});
    const {container} = await monter(p);
    await injecter(p, ecran());
    await injecter(p, maj([{id: 'c1', component: 'ChampSaisie', libelle: 'Nom', valeur: {'@path': '/nom'},
      '@checks': [{condition: {'@call': 'required', args: {value: {'@path': '/nom'}}}, message: 'Le nom est obligatoire.'}]}]));
    expect(container.querySelector('label em')).toBeNull(); // « Ada » : valide
    await injecter(p, [{version: '1.0', updateDataModel: {surfaceId: 's', path: '/nom', value: ''}}]);
    expect(container.querySelector('label em')!.textContent).toBe('Le nom est obligatoire.');
    expect(container.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
  });
});
