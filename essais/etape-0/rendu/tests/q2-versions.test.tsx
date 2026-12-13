// Question 2 : quelles versions du protocole ces paquets parlent-ils, sous quelle forme exacte ?
import {describe, test, expect} from 'vitest';
import {z} from 'zod';
import {Catalog, MessageProcessor, SUPPORTED_PROTOCOL_VERSIONS} from '@a2ui/web_core';
import {CommonSchemas as V09} from '@a2ui/web_core/v0_9';
import {createComponentImplementation} from '@a2ui/react';
import {catalogueNeutre} from '../src/catalogue-neutre';
import {CAT, STRICT, ecran, moteur, monter, injecter, etat} from './aide';

const journal = (titre: string, objet: unknown) => console.log(`${titre} : ${JSON.stringify(objet)}`);
const erreurs = (p: MessageProcessor<any>, m: unknown) => p.processMessagesWithErrors(m).map(e => `${e.error.code} ${e.error.path ?? ''} ${e.error.message}`);

describe('Q2 — versions du protocole', () => {
  test('web_core 0.18.0 déclare quatre versions', () => {
    journal('SUPPORTED_PROTOCOL_VERSIONS', [...SUPPORTED_PROTOCOL_VERSIONS]);
    expect([...SUPPORTED_PROTOCOL_VERSIONS]).toEqual(['0.8', '0.9', '0.9.1', '1.0']);
  });

  test('1.0 : forme exacte des quatre messages acceptés', async () => {
    const p = moteur({validationConfig: STRICT});
    expect(erreurs(p, ecran())).toEqual([]); // createSurface, updateComponents, updateDataModel
    expect(etat(p)).toHaveLength(4);
    expect(erreurs(p, [{version: '1.0', deleteSurface: {surfaceId: 's'}}])).toEqual([]);
    expect(p.getSurface('s')).toBeUndefined();
  });

  test('1.0 : le champ `version` vaut exactement "1.0" ; absent, "v1.0" ou clé en trop → refus', () => {
    const p = moteur({validationConfig: STRICT});
    const r = {
      absent: erreurs(p, [{createSurface: {surfaceId: 'a', catalogId: CAT}}]),
      v1_0: erreurs(p, [{version: 'v1.0', createSurface: {surfaceId: 'a', catalogId: CAT}}]),
      v2: erreurs(p, [{version: '2.0', createSurface: {surfaceId: 'a', catalogId: CAT}}]),
      cleEnTrop: erreurs(p, [{version: '1.0', createSurface: {surfaceId: 'a', catalogId: CAT, theme: {}}}]),
      sansCatalogue: erreurs(p, [{version: '1.0', createSurface: {surfaceId: 'a'}}]),
    };
    journal('VERSION', r);
    expect(r.absent[0]).toContain("missing a valid 'version' string");
    expect(r.v1_0[0]).toContain('expected "1.0"');
    expect(r.v2[0]).toContain('Unsupported protocol version');
    expect(r.cleEnTrop[0]).toContain('theme');
    // Constaté : en 1.0, `catalogId` est facultatif (surface sans catalogue par défaut).
    expect(r.sansCatalogue).toEqual([]);
    expect(p.getSurface('a')!.defaultCatalog).toBeUndefined();
  });

  test('un catalogue est lié à UNE version : messages v0.9 / v0.9.1 refusés sur un catalogue 1.0', () => {
    const p = moteur({validationConfig: STRICT});
    for (const version of ['v0.9', 'v0.9.1']) {
      const e = erreurs(p, [{version, createSurface: {surfaceId: 'a', catalogId: CAT}}]);
      expect(e[0]).toContain(`does not match message protocol version (${version})`);
    }
    expect(catalogueNeutre.protocolVersion).toBe('1.0');
  });

  test('v0.9 marche aussi avec le même moteur React, mais avec un AUTRE catalogue et une autre syntaxe', async () => {
    // Différences constatées : version "v0.9", liaison {path} (pas {'@path'}), `checks` (pas `@checks`).
    const TexteV09 = createComponentImplementation(
      {name: 'Texte', schema: z.object({texte: V09.DynamicString}).strict()},
      ({props}) => <p>{props.texte}</p>,
    );
    const PageV09 = createComponentImplementation(
      {name: 'Page', schema: z.object({enfants: V09.ChildList}).strict(), allowedParents: ['Surface'], allowedChildren: ['Texte']},
      ({props, buildChild}) => <main>{(props.enfants as unknown as string[]).map(id => <div key={id}>{buildChild(id)}</div>)}</main>,
    );
    const cat09 = new Catalog('urn:test:v09', '0.9', [PageV09, TexteV09], []);
    const p = moteur({validationConfig: STRICT}, [cat09]);
    const {container} = await monter(p);
    await injecter(p, [
      {version: 'v0.9', createSurface: {surfaceId: 's', catalogId: cat09.id}},
      {version: 'v0.9', updateComponents: {surfaceId: 's', components: [
        {id: 'root', component: 'Page', enfants: ['t']},
        {id: 't', component: 'Texte', texte: {path: '/m'}},
      ]}},
      {version: 'v0.9', updateDataModel: {surfaceId: 's', path: '/m', value: 'rendu en v0.9'}},
    ]);
    expect(container.querySelector('p')!.textContent).toBe('rendu en v0.9');
    const r = {
      // v0.9.1 est accepté sur une surface v0.9
      v091: erreurs(p, [{version: 'v0.9.1', updateDataModel: {surfaceId: 's', path: '/m', value: 'x'}}]),
      // la syntaxe 1.0 {'@path'} n'est pas une liaison valide en v0.9
      arobasePath: erreurs(p, [{version: 'v0.9', updateComponents: {surfaceId: 's', components: [{id: 't', component: 'Texte', texte: {'@path': '/m'}}]}}]),
      // allowedChildren s'applique aussi en v0.9
      enfantInterdit: erreurs(p, [{version: 'v0.9', updateComponents: {surfaceId: 's', components: [{id: 'root', component: 'Page', enfants: ['t', 'p2']}, {id: 'p2', component: 'Page', enfants: []}]}}]),
      // message 1.0 sur surface v0.9
      message10: erreurs(p, [{version: '1.0', updateDataModel: {surfaceId: 's', path: '/m', value: 'x'}}]),
    };
    journal('V0.9', r);
    expect(r.v091).toEqual([]);
    expect(r.arobasePath[0]).toContain('VALIDATION_FAILED');
    // Constaté : en v0.9 la règle s'applique, mais le code sortant est VALIDATION_FAILED.
    // Les codes UNALLOWED_PARENT / UNALLOWED_CHILD n'existent qu'en 1.0.
    expect(r.enfantInterdit[0]).toMatch(/^VALIDATION_FAILED .*cannot contain child 'p2'/);
    // Constaté (surprise) : un updateDataModel « 1.0 » est accepté sur une surface v0.9.
    expect(r.message10).toEqual([]);
  });

  test('ce que le moteur annonce à l’agent : getRendererCapabilities', () => {
    const p = moteur();
    const cap = p.getRendererCapabilities({versions: ['1.0'], includeInlineCatalogs: true}) as any;
    journal('CAPACITÉS (clés)', Object.keys(cap));
    journal('CAPACITÉS (extrait)', JSON.stringify(cap).slice(0, 400));
    expect(JSON.stringify(cap)).toContain(CAT);
  });
});
