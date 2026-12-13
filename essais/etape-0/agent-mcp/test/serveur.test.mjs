// Essai de bout en bout du serveur MCP d'essai. Aucun modèle n'est appelé : le « client » est ce script.
// Lancement : npm test   (les échanges bruts sont écrits dans sorties/echanges-mcp.json)
import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {ResourceUpdatedNotificationSchema, LATEST_PROTOCOL_VERSION} from '@modelcontextprotocol/sdk/types.js';
import {Coeur} from '../src/coeur.mjs';
import {creerServeurMcp, TYPE_A2UI, URI_CATALOGUE, uriSurface} from '../src/serveur.mjs';

const PORT = Number(process.env.A2UI_PORT ?? 5182);
const brut = {};
test.after(() => writeFileSync(new URL('../sorties/echanges-mcp.json', import.meta.url), JSON.stringify(brut, null, 2)));

const ECRAN = [
  {id: 'root', component: 'Column', children: ['titre', 'bouton']},
  {id: 'titre', component: 'Text', text: 'Bonjour'},
  {id: 'bouton', component: 'Button', child: 'libelle', variant: 'primary', action: {event: {name: 'valider'}}},
  {id: 'libelle', component: 'Text', text: 'Valider'},
];
const json = resultat => JSON.parse(resultat.content[0].text);
const attendre = async (condition, quoi, delai = 5000) => {
  for (const fin = Date.now() + delai; Date.now() < fin;) {
    if (await condition()) return;
    await new Promise(r => setTimeout(r, 25));
  }
  assert.fail(`délai dépassé : ${quoi}`);
};

/** Le scénario demandé, joué par n'importe quel client MCP connecté. */
async function scenario(client, surfaceId, note) {
  const cree = await client.callTool({name: 'creer_surface', arguments: {surfaceId, composants: ECRAN, donnees: {nom: 'Ada'}}});
  note.creer_surface = cree;
  assert.ok(!cree.isError);
  assert.equal(cree.content[1].resource.mimeType, TYPE_A2UI);
  assert.equal(cree.content[1].resource.uri, uriSurface(surfaceId));
  const messages = JSON.parse(cree.content[1].resource.text);
  assert.deepEqual(Object.keys(messages[0]), ['version', 'createSurface']);
  assert.equal(messages[0].version, '1.0');

  const modifie = await client.callTool({name: 'modifier_composants', arguments: {surfaceId,
    composants: [{id: 'titre', component: 'Text', text: 'Bonsoir', variant: 'caption'}]}});
  note.modifier_composants = modifie;
  assert.ok(!modifie.isError);

  const lu = await client.callTool({name: 'lire_surface', arguments: {surfaceId}});
  note.lire_surface = lu;
  assert.deepEqual(json(lu).composants.find(c => c.id === 'titre'), {id: 'titre', component: 'Text', text: 'Bonsoir', variant: 'caption'});
  assert.equal(json(lu).composants.length, 4);
  assert.deepEqual(json(lu).donnees, {nom: 'Ada'});

  const refus = await client.callTool({name: 'modifier_composants', arguments: {surfaceId,
    composants: [{id: 'titre', component: 'Text', text: 'CASSÉ', variant: 'geant'}]}});
  note.erreur_de_validation = refus;
  assert.equal(refus.isError, true);
  assert.equal(json(refus).erreur.code, 'VALIDATION_FAILED');
  assert.equal(json(refus).erreur.path, '/components/0/variant');
  assert.equal(json(refus).erreur.composantId, 'titre');
  assert.equal(json(refus).erreur.surfaceId, surfaceId);
  const apres = await client.callTool({name: 'lire_surface', arguments: {surfaceId}});
  assert.equal(json(apres).composants.find(c => c.id === 'titre').text, 'Bonsoir', 'un refus ne change pas l’état');
}

test('en mémoire : outils, erreurs, ressources, abonnement', async t => {
  const coeur = new Coeur();
  const diffuses = [];
  coeur.ecouter(messages => diffuses.push(...messages));
  const serveur = creerServeurMcp(coeur);
  const [cote_client, cote_serveur] = InMemoryTransport.createLinkedPair();
  // Capacités A2UI du client, aux deux emplacements lus dans le guide (2025-11-25) et la spécification (extensions).
  const rendu = {rendererCapabilities: {'1.0': {supportedCatalogIds: [coeur.catalogue.id]}}};
  const client = new Client({name: 'essai', version: '0.0.0'}, {capabilities: {a2ui: rendu, extensions: {'org.a2ui/ui': rendu}}});
  await Promise.all([serveur.connect(cote_serveur), client.connect(cote_client)]);
  const note = (brut['en mémoire'] = {versionMcp: LATEST_PROTOCOL_VERSION});

  await t.test('la liste des outils porte un schéma JSON', async () => {
    const {tools} = await client.listTools();
    note.listTools = tools;
    assert.deepEqual(tools.map(o => o.name).sort(), ['creer_surface', 'lire_surface', 'modifier_composants', 'valider']);
    const schema = tools.find(o => o.name === 'creer_surface').inputSchema;
    assert.deepEqual(schema.required, ['surfaceId', 'composants']);
    assert.equal(schema.properties.composants.type, 'array');
  });

  await t.test('créer, modifier, lire, refuser', async () => {
    await scenario(client, 'ecran', note);
    assert.deepEqual(diffuses.map(m => Object.keys(m)[1]), ['createSurface', 'updateComponents'], 'le refus ne diffuse rien');
  });

  await t.test('valider sans appliquer', async () => {
    const bon = await client.callTool({name: 'valider', arguments: {composants: ECRAN}});
    assert.deepEqual(json(bon), {valide: true});
    const cas = {
      'composant inconnu': [[{id: 'root', component: 'Carrousel'}], 'VALIDATION_FAILED', '/components/0/component'],
      'propriété inconnue': [[{id: 'root', component: 'Text', text: 'x', couleur: 'rouge'}], 'VALIDATION_FAILED', '/components/0/couleur'],
      'propriété obligatoire absente': [[{id: 'root', component: 'Text'}], 'VALIDATION_FAILED', '/components/0/text'],
      'enfant inexistant': [[{id: 'root', component: 'Column', children: ['fantome']}], 'INTEGRITY_ERROR', undefined],
      'pas de racine': [[{id: 'page', component: 'Text', text: 'x'}], 'INTEGRITY_ERROR', undefined],
    };
    note.valider = {};
    for (const [nom, [composants, code, chemin]] of Object.entries(cas)) {
      const r = json(await client.callTool({name: 'valider', arguments: {composants}}));
      note.valider[nom] = r;
      assert.equal(r.valide, false, nom);
      assert.equal(r.erreur.code, code, nom);
      assert.equal(r.erreur.path, chemin, nom);
    }
    assert.equal(coeur.surfaces.length, 1, 'valider ne crée aucune surface');
  });

  await t.test('des arguments hors du schéma de l’outil sont refusés par le SDK avant le cœur', async () => {
    const r = await client.callTool({name: 'creer_surface', arguments: {surfaceId: 'x', composants: 'pas une liste'}}).catch(e => ({exception: e.message, code: e.code}));
    note.arguments_hors_schema = r;
    assert.ok(r.isError || r.exception, JSON.stringify(r));
    assert.deepEqual(coeur.surfaces, ['ecran']);
  });

  await t.test('ressources : catalogue et état de la surface', async () => {
    const {resources} = await client.listResources();
    const {resourceTemplates} = await client.listResourceTemplates();
    note.listResources = resources; note.listResourceTemplates = resourceTemplates;
    assert.deepEqual(resources.map(r => r.uri).sort(), [URI_CATALOGUE, uriSurface('ecran')].sort());
    const catalogue = JSON.parse((await client.readResource({uri: URI_CATALOGUE})).contents[0].text);
    assert.equal(Object.keys(catalogue.components).length, 18);
    const surface = (await client.readResource({uri: uriSurface('ecran')})).contents[0];
    note.readResource_surface = surface;
    assert.equal(surface.mimeType, TYPE_A2UI);
    const [message] = JSON.parse(surface.text);
    assert.equal(message.createSurface.components.length, 4);
    // L'instantané relu est lui-même un message valide : un moteur de rendu neuf peut l'appliquer.
    assert.equal(new Coeur().creerSurface('copie', message.createSurface.components, message.createSurface.dataModel).length, 1);
  });

  await t.test('abonnement : une modification notifie la ressource', async () => {
    assert.equal(serveur.server.getCapabilities().resources.subscribe, true);
    const notifications = [];
    client.setNotificationHandler(ResourceUpdatedNotificationSchema, n => { notifications.push(n.params.uri); });
    await client.subscribeResource({uri: uriSurface('ecran')});
    await client.callTool({name: 'modifier_composants', arguments: {surfaceId: 'ecran', composants: [{id: 'libelle', component: 'Text', text: 'Envoyer'}]}});
    await attendre(() => notifications.length === 1, 'notification de ressource');
    note.notifications = notifications;
    assert.deepEqual(notifications, [uriSurface('ecran')]);
    await client.unsubscribeResource({uri: uriSurface('ecran')});
    await client.callTool({name: 'modifier_composants', arguments: {surfaceId: 'ecran', composants: [{id: 'libelle', component: 'Text', text: 'OK'}]}});
    await new Promise(r => setTimeout(r, 100));
    assert.equal(notifications.length, 1, 'plus de notification après désabonnement');
  });

  await t.test('capacités A2UI du client : ce que le serveur en voit', () => {
    const vues = serveur.server.getClientCapabilities();
    note.capacites_client_vues_par_le_serveur = vues;
    t.diagnostic(`capacités vues par le serveur : ${JSON.stringify(vues)}`);
    assert.deepEqual(vues.extensions?.['org.a2ui/ui'], rendu);
  });

  await client.close();
});

test('cœur : catalogue sur mesure (parents et enfants permis) et clés d’enveloppe', async () => {
  const coeur = new Coeur(new URL('../catalogues-essai/sur-mesure.json', import.meta.url).pathname);
  const serveur = creerServeurMcp(coeur);
  const [cote_client, cote_serveur] = InMemoryTransport.createLinkedPair();
  const client = new Client({name: 'essai', version: '0.0.0'});
  await Promise.all([serveur.connect(cote_serveur), client.connect(cote_client)]);
  const creer = composants => client.callTool({name: 'creer_surface', arguments: {surfaceId: 's', composants}});
  const titre = {id: 't', component: 'Titre', texte: 'x', '@metadata': {extensions: {a2dsfr_note: 'essai'}}};

  const parent = json(await creer([{id: 'root', component: 'Section', children: ['t']}, titre])).erreur;
  assert.deepEqual([parent.code, parent.path, parent.composantId], ['UNALLOWED_PARENT', '/components/0', 'root']);
  const enfant = json(await creer([{id: 'root', component: 'Page', children: ['t']}, titre])).erreur;
  assert.deepEqual([enfant.code, enfant.path, enfant.composantId], ['UNALLOWED_CHILD', '/components/0/children/0', 'root']);
  brut['catalogue sur mesure'] = {parent, enfant};
  assert.deepEqual(coeur.surfaces, [], 'les refus n’ont rien créé');

  assert.ok(!(await creer([{id: 'root', component: 'Page', children: ['s1']}, {id: 's1', component: 'Section', children: ['t']}, titre])).isError);
  assert.deepEqual(coeur.lireSurface('s').composants.at(-1), titre, '« @metadata » est relu');
  await client.close();
});

/** Écoute le flux SSE comme le ferait le moteur de rendu. */
async function ecouterFlux(url) {
  const arret = new AbortController();
  const reponse = await fetch(url, {signal: arret.signal});
  assert.equal(reponse.headers.get('content-type'), 'text/event-stream');
  const recus = [];
  (async () => {
    let tampon = '';
    for await (const bloc of reponse.body.pipeThrough(new TextDecoderStream())) {
      tampon += bloc;
      for (let i; (i = tampon.indexOf('\n\n')) >= 0; tampon = tampon.slice(i + 2)) {
        const donnees = tampon.slice(0, i).split('\n').filter(l => l.startsWith('data: ')).map(l => l.slice(6)).join('\n');
        if (donnees) recus.push(JSON.parse(donnees));
      }
    }
  })().catch(() => {});
  return {recus, fermer: () => arret.abort()};
}

test(`processus réel : MCP par stdio et par HTTP, messages A2UI reçus en SSE sur le port ${PORT}`, async t => {
  const flux = `http://127.0.0.1:${PORT}/a2ui/flux`;
  const transport = new StdioClientTransport({command: process.execPath, args: ['src/serveur.mjs'],
    cwd: new URL('..', import.meta.url).pathname, env: {...process.env, A2UI_PORT: String(PORT)}, stderr: 'pipe'});
  let journal = '';
  transport.stderr.on('data', d => { journal += d; });
  const client = new Client({name: 'essai-stdio', version: '0.0.0'});
  await client.connect(transport);
  const note = (brut['processus réel'] = {pid: transport.pid});
  t.after(async () => { await client.close(); note.journal_stderr = journal; }); // ferme stdin : le serveur s'arrête de lui-même
  await attendre(() => fetch(flux, {signal: AbortSignal.timeout(500)}).then(r => (r.body.cancel(), r.ok), () => false), 'ouverture du port');

  const ecouteur = await ecouterFlux(flux);
  await scenario(client, 'ecran', note);
  await attendre(() => ecouteur.recus.length >= 2, 'deux événements SSE');
  await new Promise(r => setTimeout(r, 150)); // laisse le temps à un éventuel troisième événement (le refus) d'arriver
  note.sse_recus = ecouteur.recus;
  assert.equal(ecouteur.recus.length, 2, 'créer + modifier ; le refus ne diffuse rien');
  assert.deepEqual(ecouteur.recus[0], JSON.parse(note.creer_surface.content[1].resource.text), 'SSE = messages du résultat d’outil');
  assert.deepEqual(ecouteur.recus[1], [{version: '1.0', updateComponents: {surfaceId: 'ecran',
    components: [{id: 'titre', component: 'Text', text: 'Bonsoir', variant: 'caption'}]}}]);

  await t.test('un écouteur arrivé en retard reçoit l’état courant', async () => {
    const tardif = await ecouterFlux(flux);
    await attendre(() => tardif.recus.length >= 1, 'instantané');
    note.sse_instantane = tardif.recus[0];
    const titre = tardif.recus[0][0].createSurface.components.find(c => c.id === 'titre');
    assert.equal(titre.text, 'Bonsoir');
    tardif.fermer();
  });

  await t.test('le même processus répond aussi en MCP « streamable HTTP » sur le même état', async () => {
    const http = new Client({name: 'essai-http', version: '0.0.0'});
    await http.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${PORT}/mcp`)));
    const lu = json(await http.callTool({name: 'lire_surface', arguments: {surfaceId: 'ecran'}}));
    assert.equal(lu.composants.find(c => c.id === 'titre').text, 'Bonsoir');
    await http.callTool({name: 'modifier_composants', arguments: {surfaceId: 'ecran', composants: [{id: 'titre', component: 'Text', text: 'Par HTTP'}]}});
    await attendre(() => ecouteur.recus.length === 3, 'événement SSE après un appel par HTTP');
    assert.equal(ecouteur.recus[2][0].updateComponents.components[0].text, 'Par HTTP');
    await http.close();
  });

  ecouteur.fermer();
});

test('après les essais, le port est libéré', async () => {
  await attendre(() => fetch(`http://127.0.0.1:${PORT}/a2ui/flux`, {signal: AbortSignal.timeout(300)}).then(r => (r.body.cancel(), false), () => true), 'fermeture du port');
});
