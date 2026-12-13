// Q2 — Valider une description A2UI sans modèle, dans Node, contre un catalogue.
// Trois voies officielles comparées sur les mêmes cas :
//   A. validatePayload(catalogues, messages)                    (@a2ui/agent)   → lève une exception
//   B. new MessageProcessor(...).processMessagesWithErrors(...) (@a2ui/web_core) → rend des messages « error » du protocole
//   B'. le même avec {validationConfig: STRICT_VALIDATION}
//   A→fil. l'exception de A convertie en message « error » du protocole par mapErrorToRendererMessage (@a2ui/web_core/processing)
//   C. DirectJsonParser (texte brut → messages)                 (@a2ui/agent)   → pour le JSON mal formé
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {CatalogConfig, Catalog, validatePayload, DirectJsonFormatFactory} from '@a2ui/agent';
import {MessageProcessor, STRICT_VALIDATION} from '@a2ui/web_core';
import {mapErrorToRendererMessage} from '@a2ui/web_core/processing';
import Ajv2020 from 'ajv/dist/2020.js';

const base = CatalogConfig.fromPath(fileURLToPath(
  new URL('v1_0/schemas/catalogs/basic/catalog.json', import.meta.resolve('@a2ui/web_core')))).catalog;
const surMesure = CatalogConfig.fromPath(fileURLToPath(new URL('../catalogues-essai/sur-mesure.json', import.meta.url))).catalog;
console.log('catalogue de base   :', base.id, `(${base.components.size} composants)`);
console.log('catalogue sur mesure:', surMesure.id, `(${[...surMesure.components.keys()].join(', ')})`);
console.log('  instructions lues  :', JSON.stringify(surMesure.instructions));
console.log('  Section.allowedParents / allowedChildren :', surMesure.components.get('Section').allowedParents, surMesure.components.get('Section').allowedChildren);

const V = '1.0';
const surface = (catalogue, composants, id = 's') => [
  {version: V, createSurface: {surfaceId: id, catalogId: catalogue.id}},
  {version: V, updateComponents: {surfaceId: id, components: composants}},
];
const texte = (id, t = 'x') => ({id, component: 'Text', text: t});

const cas = [
  ['01 valide (base)', base, surface(base, [{id: 'root', component: 'Column', children: ['a']}, texte('a')])],
  ['02 composant inconnu', base, surface(base, [{id: 'root', component: 'Carrousel'}])],
  ['03 propriété inconnue', base, surface(base, [{id: 'root', component: 'Text', text: 'x', couleur: 'rouge'}])],
  ['04 valeur hors énumération', base, surface(base, [{id: 'root', component: 'Text', text: 'x', variant: 'geant'}])],
  ['05 propriété obligatoire absente', base, surface(base, [{id: 'root', component: 'Text'}])],
  ['06 mauvais type (text: 42)', base, surface(base, [{id: 'root', component: 'Text', text: 42}])],
  ['07 enfant inexistant', base, surface(base, [{id: 'root', component: 'Column', children: ['a', 'fantome']}, texte('a')])],
  ['08 pas de racine « root »', base, surface(base, [{id: 'page', component: 'Column', children: ['a']}, texte('a')])],
  ['09 composant orphelin', base, surface(base, [{id: 'root', component: 'Column', children: ['a']}, texte('a'), texte('seul')])],
  ['10 id en double dans un message', base, surface(base, [{id: 'root', component: 'Column', children: ['a']}, texte('a', '1'), texte('a', '2')])],
  ['11 cycle (a contient a)', base, surface(base, [{id: 'root', component: 'Column', children: ['a']}, {id: 'a', component: 'Column', children: ['a']}])],
  ['12 id avec tiret (mon-titre)', base, surface(base, [{id: 'root', component: 'Column', children: ['mon-titre']}, texte('mon-titre')])],
  ['13 catalogue inconnu', base, [{version: V, createSurface: {surfaceId: 's', catalogId: 'https://exemple.invalid/inconnu.json'}}]],
  ['14 version absente', base, [{createSurface: {surfaceId: 's', catalogId: base.id}}]],
  ['15 version « v0.9 » sur catalogue 1.0', base, [{version: 'v0.9', createSurface: {surfaceId: 's', catalogId: base.id}}]],
  ['16 message inconnu', base, [{version: V, creerSurface: {surfaceId: 's'}}]],
  ['17 liaison de données vers un chemin absent', base, surface(base, [{id: 'root', component: 'Text', text: {'@path': '/nulle/part'}}])],
  ['18 Button sans action', base, surface(base, [{id: 'root', component: 'Button', child: 'a'}, texte('a')])],
  ['20 valide (sur mesure)', surMesure, surface(surMesure, [
    {id: 'root', component: 'Page', children: ['s1']}, {id: 's1', component: 'Section', children: ['t']},
    {id: 't', component: 'Titre', texte: 'Bonjour', niveau: 2}])],
  ['21 parent non permis (Section à la racine)', surMesure, surface(surMesure, [
    {id: 'root', component: 'Section', children: ['t']}, {id: 't', component: 'Titre', texte: 'x'}])],
  ['22 enfant non permis (Titre dans Page)', surMesure, surface(surMesure, [
    {id: 'root', component: 'Page', children: ['t']}, {id: 't', component: 'Titre', texte: 'x'}])],
  ['23 hors énumération (niveau: 7)', surMesure, surface(surMesure, [
    {id: 'root', component: 'Page', children: ['s1']}, {id: 's1', component: 'Section', children: ['t']},
    {id: 't', component: 'Titre', texte: 'x', niveau: 7}])],
  ['24 composant du catalogue de base dans le sur-mesure', surMesure, surface(surMesure, [{id: 'root', component: 'Text', text: 'x'}])],
];

const court = s => (s.length > 230 ? s.slice(0, 230) + '…' : s);
const lignes = [];
for (const [nom, catalogue, messages] of cas) {
  let a, fil = '—';
  try { validatePayload([catalogue], messages); a = 'OK (accepté)'; }
  catch (e) {
    const d = Array.isArray(e.details) ? e.details[0] : undefined;
    a = `${e.constructor.name} code=${e.code} chemin=${e.path ?? d?.path ?? '—'} :: ${court(e.message)}`;
    if (e.details !== undefined) a += `\n      details = ${court(JSON.stringify(e.details))}`;
    const m = mapErrorToRendererMessage(e, {version: V, surfaceId: 's'}).error;
    fil = `error{code=${m.code}, path=${m.path ?? '—'}}`;
  }
  const strict = new MessageProcessor([catalogue], undefined, {validationConfig: STRICT_VALIDATION}).processMessagesWithErrors(messages);
  const bs = strict.length === 0 ? 'OK (accepté)' : strict.map(m => `error{code=${m.error.code}, path=${m.error.path ?? '—'}}`).join(' ; ');
  const erreurs = new MessageProcessor([catalogue]).processMessagesWithErrors(messages);
  const b = erreurs.length === 0 ? 'OK (accepté)'
    : erreurs.map(m => `error{code=${m.error.code}, path=${m.error.path ?? '—'}, surfaceId=${JSON.stringify(m.error.surfaceId)}}`).join(' ; ');
  lignes.push({nom, a, b});
  console.log(`\n### ${nom}\n  A validatePayload          : ${a}\n  A→fil (mapError…)          : ${fil}\n  B processMessagesWithErrors: ${b}\n  B' idem, STRICT_VALIDATION : ${bs}`);
  if (erreurs.length) console.log('    message error complet   :', court(JSON.stringify(erreurs[0])));
}

console.log('\n### 30 JSON mal formé (texte brut)');
try { JSON.parse('[{"version": "1.0", '); } catch (e) { console.log('  JSON.parse       :', e.constructor.name, e.message); }
try { new DirectJsonFormatFactory().createFormat([base]).createParser().parseResponse('<a2ui-json>[{"version": "1.0", </a2ui-json>'); }
catch (e) { console.log('  DirectJsonParser :', e.constructor.name, `code=${e.code}`, e.message); }

console.log('\n### 31 Un catalogue lui-même fautif : Catalog.fromJson, puis JSON Schema officiel catalog_definition.json (Ajv 2020-12)');
const doc = JSON.parse(readFileSync(new URL('../catalogues-essai/sur-mesure.json', import.meta.url)));
const schema = f => JSON.parse(readFileSync(new URL(`v1_0/schemas/${f}`, import.meta.resolve('@a2ui/web_core'))));
const ajv = new Ajv2020({strict: false, allErrors: true});
ajv.addSchema(schema('common_types.json'));
const validerCatalogue = ajv.compile(schema('catalog_definition.json'));
const parSchema = d => validerCatalogue(d) ? 'schéma : VALIDE'
  : 'schéma : REFUSÉ ' + validerCatalogue.errors.slice(0, 2).map(e => `${e.instancePath || '/'} ${e.message} ${JSON.stringify(e.params)}`).join(' | ');
console.log('  catalogue sur mesure tel quel →', parSchema(doc));
console.log('  catalogue de base v1.0        →', parSchema(schema('catalogs/basic/catalog.json')));
for (const [nom, mutation] of [
  ['sans catalogId', d => { delete d.catalogId; }],
  ['clé inconnue au premier niveau', d => { d.nimportequoi = 1; }],
  ['$ref vers un type inexistant', d => { d.components.Titre.properties.texte = {$ref: 'common_types.json#/$defs/Inexistant'}; }],
  ['allowedChildren nomme un composant inexistant', d => { d.components.Page.allowedChildren = ['Fantome']; }],
]) {
  const d = structuredClone(doc); mutation(d);
  let r;
  try {
    const c = Catalog.fromJson(d);
    validatePayload([c], surface(c, [{id: 'root', component: 'Page', children: ['s1']}, {id: 's1', component: 'Section', children: ['t']}, {id: 't', component: 'Titre', texte: 'x'}]));
    r = `fromJson + validatePayload : ACCEPTÉ (id=${c.id})`;
  } catch (e) { r = `fromJson + validatePayload : ${e.constructor.name} code=${e.code} :: ${court(e.message)}`; }
  console.log(`  ${nom}\n      ${r}\n      ${court(parSchema(d))}`);
}
