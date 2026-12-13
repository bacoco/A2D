// Question 5, dans Node SEUL (ni Vite, ni TypeScript, ni DOM) : relit sorties/catalogue.json — écrit par
// `npm run catalogue` à partir des contrats Zod — et valide strictement les messages de l'écran affiché.
// Usage : node scripts/valider-node.mjs
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CatalogConfig, RendererState, validatePayload} from '@a2ui/agent';
import {mapErrorToRendererMessage} from '@a2ui/web_core/processing';

const sorties = fileURLToPath(new URL('../sorties/', import.meta.url));
const catalogue = CatalogConfig.fromPath(sorties + 'catalogue.json').catalog;
const ecran = JSON.parse(readFileSync(sorties + 'ecran-messages.json', 'utf8'));
const composants = ecran[1].updateComponents.components;

console.log(`Node ${process.version} ; typeof document = ${typeof document}`);
console.log(`catalogue relu : ${catalogue.id} ; version ${catalogue.protocolVersion} ; ${catalogue.components.size} composants`);

const essayer = (nom, messages) => {
  try {
    validatePayload([catalogue], messages);
    console.log(`[accepté] ${nom}`);
  } catch (e) {
    const {error} = mapErrorToRendererMessage(e, {version: '1.0', surfaceId: 'ecran'});
    console.log(`[refusé ] ${nom}\n          code = ${error.code} ; chemin = ${error.path ?? '(aucun)'}\n          ${error.message}`);
  }
};
const avec = (id, changement) => [ecran[0], {version: '1.0', updateComponents: {surfaceId: 'ecran', components: composants.map(c => (c.id === id ? {...c, ...changement} : c))}}];

essayer('écran affiché (sorties/ecran-messages.json)', ecran);
essayer('composant inconnu (titre → Carrousel)', avec('titre', {component: 'Carrousel'}));
essayer('valeur hors énumération (alerte.severite = grave)', avec('alerte', {severite: 'grave'}));
essayer('nombre hors bornes (col1.largeur = 13)', avec('col1', {largeur: 13}));
essayer('parent non permis (Colonne col1 posée dans la Page)', avec('root', {enfants: ['col1']}));
essayer('enfant non permis (Texte dans la Grille)', avec('grille', {enfants: ['col1', 'col2', 'chapeau']}));

const etat = new RendererState([catalogue]);
etat.commit(ecran);
const surface = etat.getSurface('ecran');
console.log(`RendererState : surface « ecran » tenue dans Node, ${surface.componentsModel.size} composants, /nom = ${JSON.stringify(surface.dataModel.get('/nom'))}`);
