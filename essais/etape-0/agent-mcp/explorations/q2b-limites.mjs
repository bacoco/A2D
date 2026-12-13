// Q2 (suite) — limites de la validation officielle, observées.
import {readFileSync} from 'node:fs';
import {Catalog, validatePayload} from '@a2ui/agent';
import {Coeur} from '../src/coeur.mjs';

const coeur = new Coeur();
console.log('1. Plusieurs fautes dans une même description : combien sont rapportées ?');
console.log('  ', JSON.stringify(coeur.valider([
  {id: 'root', component: 'Column', children: ['a', 'b']},
  {id: 'a', component: 'Text', text: 'x', variant: 'geant', couleur: 'rouge'},   // deux fautes
  {id: 'b', component: 'Carrousel'},                                             // une troisième
])));

console.log('\n2. Catalogue dont un $ref ne mène nulle part : la propriété est-elle encore contrôlée ?');
const doc = JSON.parse(readFileSync(new URL('../catalogues-essai/sur-mesure.json', import.meta.url)));
doc.components.Titre.properties.texte = {$ref: 'common_types.json#/$defs/Inexistant'};
const fautif = Catalog.fromJson(doc);
for (const texte of ['un texte', 42, {n: 'importe quoi'}]) {
  try {
    validatePayload([fautif], [{version: '1.0', createSurface: {surfaceId: 's', catalogId: fautif.id, components: [
      {id: 'root', component: 'Page', children: ['s1']}, {id: 's1', component: 'Section', children: ['t']}, {id: 't', component: 'Titre', texte}]}}]);
    console.log(`   texte = ${JSON.stringify(texte)} → ACCEPTÉ`);
  } catch (e) { console.log(`   texte = ${JSON.stringify(texte)} → REFUS ${e.message.slice(0, 160)}`); }
}

console.log('\n3. Retirer un composant : le protocole n’a pas de message pour cela.');
coeur.creerSurface('s', [{id: 'root', component: 'Column', children: ['a', 'b']}, {id: 'a', component: 'Text', text: 'A'}, {id: 'b', component: 'Text', text: 'B'}]);
coeur.modifierComposants('s', [{id: 'root', component: 'Column', children: ['a']}]);
console.log('   après avoir sorti « b » des enfants de root, composants tenus :', coeur.lireSurface('s').composants.map(c => c.id).join(', '));
for (const [nom, essai] of [
  ['components: [{id: "b", component: null}]', [{id: 'b', component: null}]],
  ['components: [{id: "b"}]', [{id: 'b'}]],
]) {
  try { coeur.modifierComposants('s', essai); console.log(`   ${nom} → ACCEPTÉ ; tenus :`, coeur.lireSurface('s').composants.map(c => c.id).join(', ')); }
  catch (e) { console.log(`   ${nom} → REFUS ${e.erreur.code} ${e.erreur.message.slice(0, 120)}`); }
}
console.log('   remettre « b » sous root ensuite →', (() => { try { coeur.modifierComposants('s', [{id: 'root', component: 'Column', children: ['a', 'b']}]); return 'ACCEPTÉ (l’orphelin était resté disponible)'; } catch (e) { return 'REFUS ' + e.erreur.message; } })());

console.log('\n4. Changer le type d’un composant existant (Text → Button) :');
try { coeur.modifierComposants('s', [{id: 'b', component: 'Button', child: 'a', action: {event: {name: 'x'}}}]); console.log('   ACCEPTÉ →', JSON.stringify(coeur.lireSurface('s').composants.find(c => c.id === 'b'))); }
catch (e) { console.log('   REFUS', JSON.stringify(e.erreur)); }
