// Serveur d'essai (greffon Vite, mode dev seulement) : tient lieu d'agent.
//  GET  /flux   : SSE ; envoie les messages A2UI au moteur de rendu.
//  POST /action : reçoit les enveloppes `action` / `error` du moteur, répond par le flux SSE.
// Aucun modèle ici : les réponses sont écrites à la main.
import type {Plugin} from 'vite';
import type {ServerResponse} from 'node:http';
import {appendFileSync, mkdirSync} from 'node:fs';
import {ID_CATALOGUE_NEUTRE, ID_CATALOGUE_NEUTRE_B} from './src/identifiants.ts';

const JOURNAL = new URL('./sorties/serveur-essai.jsonl', import.meta.url);

// La MÊME liste de composants pour les deux surfaces ; seul le catalogue change.
const composants = [
  {id: 'root', component: 'Page', titre: 'Inscription', enfants: ['t1', 'c1', 'b1']},
  {id: 't1', component: 'Texte', texte: {'@path': '/message'}},
  {id: 'c1', component: 'ChampSaisie', libelle: 'Nom', valeur: {'@path': '/nom'},
   '@checks': [{condition: {'@call': 'required', args: {value: {'@path': '/nom'}}}, message: 'Le nom est obligatoire.'}]},
  {id: 'b1', component: 'Bouton', libelle: 'Envoyer', action: {event: {name: 'envoyer', context: {nom: {'@path': '/nom'}}}}},
];
const initial = (surfaceId: string, catalogId: string) => [
  {version: '1.0', createSurface: {surfaceId, catalogId}},
  {version: '1.0', updateComponents: {surfaceId, components: composants}},
  {version: '1.0', updateDataModel: {surfaceId, path: '/', value: {message: 'Message venu du serveur par SSE.', nom: ''}}},
];

export function serveurEssai(): Plugin {
  const clients = new Set<ServerResponse>();
  let recues = 0;
  const noter = (sens: string, objet: unknown) => {
    mkdirSync(new URL('./sorties/', import.meta.url), {recursive: true});
    appendFileSync(JOURNAL, JSON.stringify({sens, objet}) + '\n');
  };
  const diffuser = (messages: unknown[]) => {
    noter('serveur→rendu', messages);
    for (const c of clients) c.write(`data: ${JSON.stringify(messages)}\n\n`);
  };
  return {
    name: 'serveur-essai-a2ui',
    configureServer(server) {
      server.middlewares.use('/flux', (req, res) => {
        res.writeHead(200, {'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive'});
        clients.add(res);
        req.on('close', () => clients.delete(res));
        const messages = [...initial('a', ID_CATALOGUE_NEUTRE), ...initial('b', ID_CATALOGUE_NEUTRE_B)];
        noter('serveur→rendu', messages);
        res.write(`data: ${JSON.stringify(messages)}\n\n`);
      });
      server.middlewares.use('/action', (req, res) => {
        let corps = '';
        req.on('data', d => (corps += d));
        req.on('end', () => {
          const recu = JSON.parse(corps || '{}');
          noter('rendu→serveur', recu);
          res.writeHead(204).end();
          const a = recu.action;
          if (!a) return; // une enveloppe `error` est seulement journalisée
          recues += 1;
          // Réponse ciblée : UN composant (t1) remplacé par son id, et UNE valeur du modèle de données.
          diffuser([
            {version: '1.0', updateComponents: {surfaceId: a.surfaceId, components: [
              {id: 't1', component: 'Texte', texte: `Action « ${a.name} » nº ${recues} reçue du composant ${a.sourceComponentId} (nom : ${a.context?.nom || 'vide'}).`},
            ]}},
            {version: '1.0', updateDataModel: {surfaceId: a.surfaceId, path: '/nom', value: ''}},
          ]);
        });
      });
    },
  };
}
