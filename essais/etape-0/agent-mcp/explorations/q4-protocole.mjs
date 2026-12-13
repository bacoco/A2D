// Q4 — Quelle version du protocole parlent les paquets ? Forme des messages, « version », « catalogId », format de catalogue.
import {fileURLToPath} from 'node:url';
import {readFileSync, readdirSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {CatalogConfig, validatePayload} from '@a2ui/agent';
import {SUPPORTED_PROTOCOL_VERSIONS} from '@a2ui/web_core/processing';
import {basicCatalog} from '@a2ui/web_core/catalogs/basic/v1';

const racine = new URL('.', import.meta.resolve('@a2ui/web_core'));
const lis = f => JSON.parse(readFileSync(new URL(f, racine)));
const essaie = (nom, f) => {
  try { f(); console.log(`  [${nom}] ACCEPTÉ`); }
  catch (e) { console.log(`  [${nom}] REFUS ${e.constructor.name} :: ${e.message.slice(0, 200)}`); }
};

console.log('SUPPORTED_PROTOCOL_VERSIONS (@a2ui/web_core/processing) =', JSON.stringify([...SUPPORTED_PROTOCOL_VERSIONS]));
console.log('dossiers de schémas dans le paquet :', readdirSync(racine).filter(d => /^v\d/.test(d)).join(', '));

for (const [nom, f] of [['v1.0', 'v1_0/schemas/catalogs/basic/catalog.json'], ['v0.9', 'v0_9/schemas/catalogs/basic/catalog.json']]) {
  const c = lis(f);
  console.log(`\n== Catalogue de base ${nom} : node_modules/@a2ui/web_core/src/${f}`);
  console.log('  clés de premier niveau :', Object.keys(c).join(', '));
  console.log('  $schema =', c.$schema, '| catalogId =', c.catalogId, '| protocolVersion =', c.protocolVersion);
  console.log(`  ${Object.keys(c.components).length} composants :`, Object.keys(c.components).join(', '));
  console.log(`  ${Object.keys(c.functions).length} fonctions :`, Object.keys(c.functions).join(', '));
  const avec = cle => Object.entries(c.components).filter(([, d]) => JSON.stringify(d).includes(`"${cle}"`)).map(([n]) => n);
  console.log('  composants déclarant allowedParents :', avec('allowedParents').join(', ') || 'aucun',
    '| allowedChildren :', avec('allowedChildren').join(', ') || 'aucun', '| metadata :', avec('metadata').join(', ') || 'aucun');
  console.log('  composants « Checkable » (@checks / checks) :', Object.entries(c.components).filter(([, d]) => JSON.stringify(d).includes('Checkable')).map(([n]) => n).join(', '));
}

const def = lis('v1_0/schemas/catalog_definition.json');
console.log('\n== Format de catalogue v1.0 : node_modules/@a2ui/web_core/src/v1_0/schemas/catalog_definition.json');
console.log('  propriétés de premier niveau :', Object.keys(def.properties).join(', '), '| obligatoires :', def.required.join(', '), '| additionalProperties :', def.additionalProperties);
console.log('  propriétés propres à un composant :', Object.keys(def.$defs.ComponentDefinition.allOf[1].properties).join(', '));
console.log('  metadata (catalogue)  :', JSON.stringify(def.properties.metadata.properties), 'additionalProperties:', def.properties.metadata.additionalProperties);
const types = lis('v1_0/schemas/common_types.json').$defs;
console.log('  enveloppe d’un composant (ComponentCommon) :', Object.keys(types.ComponentCommon.properties).join(', '));
console.log('  Checkable :', Object.keys(types.Checkable.properties).join(', '), '| clé v0.9 :', Object.keys(lis('v0_9/schemas/common_types.json').$defs.Checkable.properties).join(', '));
console.log('  y a-t-il un catalog_definition.json en v0.9 ?', readdirSync(new URL('v0_9/schemas/', racine)).includes('catalog_definition.json'));

console.log('\n== Le catalogue de base exporté en objet (import {basicCatalog} from "@a2ui/web_core/catalogs/basic/v1")');
console.log('  id =', basicCatalog.id, '| protocolVersion =', basicCatalog.protocolVersion,
  '| toJson() identique au fichier catalog.json :', isDeepStrictEqual(basicCatalog.toJson(), lis('v1_0/schemas/catalogs/basic/catalog.json')));

console.log('\n== Messages v1.0 (schéma agent_to_renderer.json)');
const msg = lis('v1_0/schemas/agent_to_renderer.json').$defs;
for (const [k, d] of Object.entries(msg).filter(([k]) => k.endsWith('Message'))) {
  const cle = Object.keys(d.properties).find(x => x !== 'version');
  console.log(`  ${cle} : version=${JSON.stringify(d.properties.version)} ; champs=${Object.keys(d.properties[cle].properties ?? {}).join(', ')} ; obligatoires=${(d.properties[cle].required ?? []).join(', ')}`);
}
console.log('  messages moteur → agent :', Object.keys(lis('v1_0/schemas/renderer_to_agent.json').properties).filter(k => k !== 'version').join(', '));
console.log('  messages v0.9 serveur → client :', lis('v0_9/schemas/server_to_client.json').oneOf.map(o => o.$ref.split('/').pop()).join(', '),
  '| version =', JSON.stringify(lis('v0_9/schemas/server_to_client.json').$defs.CreateSurfaceMessage.properties.version));

console.log('\n== Essais exécutés : quelles formes sont acceptées ?');
const c10 = CatalogConfig.fromPath(fileURLToPath(new URL('v1_0/schemas/catalogs/basic/catalog.json', racine))).catalog;
const id09 = 'https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json';
const c09 = CatalogConfig.fromPath(fileURLToPath(new URL('v0_9/schemas/catalogs/basic/catalog.json', racine)), [], 'v0.9', id09).catalog;
const comps = [{id: 'root', component: 'Text', text: 'x'}];
essaie('1.0 : version "1.0", createSurface avec components en ligne', () => validatePayload([c10], [{version: '1.0', createSurface: {surfaceId: 's', catalogId: c10.id, components: comps}}]));
essaie('1.0 : version "v1.0"', () => validatePayload([c10], [{version: 'v1.0', createSurface: {surfaceId: 's', catalogId: c10.id, components: comps}}]));
essaie('1.0 : createSurface sans catalogId (un seul catalogue actif)', () => validatePayload([c10], [{version: '1.0', createSurface: {surfaceId: 's', components: comps}}]));
essaie('1.0 : createSurface puis updateComponents', () => validatePayload([c10], [{version: '1.0', createSurface: {surfaceId: 's', catalogId: c10.id}}, {version: '1.0', updateComponents: {surfaceId: 's', components: comps}}]));
essaie('0.9 : version "v0.9", createSurface puis updateComponents', () => validatePayload([c09], [{version: 'v0.9', createSurface: {surfaceId: 's', catalogId: id09}}, {version: 'v0.9', updateComponents: {surfaceId: 's', components: comps}}]));
essaie('0.9 : createSurface avec components en ligne', () => validatePayload([c09], [{version: 'v0.9', createSurface: {surfaceId: 's', catalogId: id09, components: comps}}]));
essaie('0.9 : version "0.9" (sans v)', () => validatePayload([c09], [{version: '0.9', createSurface: {surfaceId: 's', catalogId: id09}}]));
essaie('0.9 : version "v0.9.1"', () => validatePayload([c09], [{version: 'v0.9.1', createSurface: {surfaceId: 's', catalogId: id09}}]));
essaie('catalogues 0.9 et 1.0 ensemble', () => validatePayload([c09, c10], [{version: '1.0', createSurface: {surfaceId: 's', catalogId: c10.id}}]));
