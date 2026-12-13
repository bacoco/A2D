// Q3 — @a2ui/web_core tient-il l'état d'une surface dans Node, sans DOM ?
// Partie 1 : MessageProcessor seul (@a2ui/web_core). Partie 2 : RendererState (@a2ui/agent), qui l'enveloppe.
import {fileURLToPath} from 'node:url';
import {MessageProcessor} from '@a2ui/web_core';
import {CatalogConfig, RendererState} from '@a2ui/agent';

console.log('Node', process.version, '| typeof document =', typeof document, '| typeof window =', typeof window);
const base = CatalogConfig.fromPath(fileURLToPath(
  new URL('v1_0/schemas/catalogs/basic/catalog.json', import.meta.resolve('@a2ui/web_core')))).catalog;
const V = '1.0';
const arbre = surface => Object.fromEntries([...surface.componentsModel.entries].map(([id, c]) => [id, {component: c.type, ...c.properties}]));
const montre = (t, x) => console.log(`\n--- ${t}\n${typeof x === 'string' ? x : JSON.stringify(x)}`);

console.log('\n===== Partie 1 : MessageProcessor (@a2ui/web_core) =====');
const mp = new MessageProcessor([base]);
mp.onSurfaceCreated(s => console.log(`[événement] surface créée : ${s.id}`));
mp.onSurfaceDeleted(id => console.log(`[événement] surface supprimée : ${id}`));
mp.processMessages([
  {version: V, createSurface: {surfaceId: 'ecran', catalogId: base.id}},
  {version: V, updateComponents: {surfaceId: 'ecran', components: [
    {id: 'root', component: 'Column', children: ['titre', 'texte']},
    {id: 'titre', component: 'Text', text: 'Bonjour'},
    {id: 'texte', component: 'Text', text: {'@path': '/message'}},
  ]}},
  {version: V, updateDataModel: {surfaceId: 'ecran', path: '/message', value: 'Premier message'}},
]);
const s = mp.getSurface('ecran');
montre('arbre relu après createSurface + updateComponents', arbre(s));
montre('données relues (dataModel.get("/"))', s.dataModel.get('/'));
s.componentsModel.get('titre').onUpdated.subscribe(c => console.log(`[événement] composant modifié : ${c.id} → ${JSON.stringify(c.properties)}`));
mp.processMessages({version: V, updateComponents: {surfaceId: 'ecran', components: [{id: 'titre', component: 'Text', text: 'Bonsoir', variant: 'caption'}]}});
montre('après updateComponents sur le seul « titre »', arbre(s));
mp.processMessages({version: V, updateDataModel: {surfaceId: 'ecran', path: '/message', value: 'Second message'}});
montre('données après updateDataModel', s.dataModel.get('/'));
montre('getRendererDataModel()', mp.getRendererDataModel());
mp.processMessages({version: V, deleteSurface: {surfaceId: 'ecran'}});
montre('surfaces restantes après deleteSurface', [...mp.getSurfaces().keys()]);

console.log('\n===== Partie 2 : RendererState (@a2ui/agent) — applique ET valide, tout ou rien =====');
const etat = new RendererState([base]);
const essaie = (nom, f) => {
  try { console.log(`[${nom}] OK →`, JSON.stringify(f())); }
  catch (e) { console.log(`[${nom}] REFUS ${e.constructor.name} code=${e.code} chemin=${e.path ?? '—'} :: ${e.message}`); }
};
essaie('commit : création en un message (createSurface avec components et dataModel)', () => etat.commit([
  {version: V, createSurface: {surfaceId: 'ecran', catalogId: base.id, dataModel: {message: 'Salut'}, components: [
    {id: 'root', component: 'Column', children: ['titre', 'texte']},
    {id: 'titre', component: 'Text', text: 'Bonjour'},
    {id: 'texte', component: 'Text', text: {'@path': '/message'}},
  ]}}]));
montre('arbre', arbre(etat.getSurface('ecran')));
essaie('commit : modification fautive (variant hors énumération)', () => etat.commit(
  {version: V, updateComponents: {surfaceId: 'ecran', components: [{id: 'titre', component: 'Text', text: 'CASSÉ', variant: 'geant'}]}}));
montre('« titre » après le refus (doit être inchangé)', arbre(etat.getSurface('ecran')).titre);
essaie('commit : deux composants dont le second est fautif (tout ou rien)', () => etat.commit(
  {version: V, updateComponents: {surfaceId: 'ecran', components: [
    {id: 'titre', component: 'Text', text: 'MODIFIÉ'}, {id: 'texte', component: 'Carrousel'}]}}));
montre('« titre » après le refus (doit être inchangé)', arbre(etat.getSurface('ecran')).titre);
essaie('commit : ajout d’un bouton (parent + 2 nouveaux composants)', () => etat.commit(
  {version: V, updateComponents: {surfaceId: 'ecran', components: [
    {id: 'root', component: 'Column', children: ['titre', 'texte', 'bouton']},
    {id: 'bouton', component: 'Button', child: 'libelle', action: {event: {name: 'valider'}}},
    {id: 'libelle', component: 'Text', text: 'Valider'}]}}));
essaie('commit : mise à jour partielle sans « component » (seulement id + text)', () => etat.commit(
  {version: V, updateComponents: {surfaceId: 'ecran', components: [{id: 'titre', text: 'Sans type'}]}}));
essaie('commit : retirer « texte » en le sortant de la liste des enfants de root', () => etat.commit(
  {version: V, updateComponents: {surfaceId: 'ecran', components: [{id: 'root', component: 'Column', children: ['titre', 'bouton']}]}}));
montre('identifiants présents après la tentative de retrait', [...etat.getSurface('ecran').componentsModel.keys]);
essaie('commit : createSurface sur un surfaceId déjà pris', () => etat.commit({version: V, createSurface: {surfaceId: 'ecran', catalogId: base.id}}));
essaie('commit : updateComponents sur une surface inconnue', () => etat.commit(
  {version: V, updateComponents: {surfaceId: 'inconnue', components: [{id: 'root', component: 'Text', text: 'x'}]}}));
essaie('commit : updateDataModel', () => etat.commit({version: V, updateDataModel: {surfaceId: 'ecran', path: '/message', value: 'Nouveau'}}));
montre('données', etat.getSurface('ecran').dataModel.get('/'));
essaie('transaction qui échoue au second commit', () => etat.transaction(e => {
  e.apply({version: V, updateDataModel: {surfaceId: 'ecran', path: '/message', value: 'NE DOIT PAS RESTER'}});
  e.apply({version: V, updateComponents: {surfaceId: 'ecran', components: [{id: 'titre', component: 'Inconnu'}]}});
}));
montre('données après la transaction refusée (doit valoir « Nouveau »)', etat.getSurface('ecran').dataModel.get('/'));
essaie('commit : deleteSurface', () => etat.commit({version: V, deleteSurface: {surfaceId: 'ecran'}}));
essaie('commit : recréer le même surfaceId après suppression', () => etat.commit({version: V, createSurface: {surfaceId: 'ecran', catalogId: base.id, components: [{id: 'root', component: 'Text', text: 'x'}]}}));
montre('surfaces', etat.surfaceIds);
