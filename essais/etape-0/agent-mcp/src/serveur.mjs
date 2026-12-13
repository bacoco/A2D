// Serveur MCP d'essai au-dessus du catalogue de base d'A2UI.
// Un seul processus : MCP sur stdio et sur HTTP (POST /mcp), et diffusion des messages A2UI en SSE (GET /a2ui/flux).
// Lancement : node src/serveur.mjs   (port 5182, ou variable A2UI_PORT)
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {z} from 'zod';
import {McpServer, ResourceTemplate} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {SubscribeRequestSchema, UnsubscribeRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {Coeur, CATALOGUE_DE_BASE, ErreurA2ui} from './coeur.mjs';

// Lus dans le guide « A2UI over MCP » et la spécification de l'extension MCP d'A2UI (v1.0).
export const TYPE_A2UI = 'application/a2ui+json';
export const uriSurface = surfaceId => `a2ui://surfaces/${surfaceId}`;
export const URI_CATALOGUE = 'a2dsfr://catalogue';

const composants = z.array(z.object({id: z.string(), component: z.string()}).passthrough()).min(1)
  .describe('Liste à plat de composants A2UI : {id, component, …propriétés}. Les enfants sont désignés par leur id.');

const texte = objet => ({type: 'text', text: typeof objet === 'string' ? objet : JSON.stringify(objet)});

/** Résultat d'outil selon le guide : un texte de repli + les messages A2UI en ressource embarquée. */
const succes = (resume, surfaceId, messages) => ({content: [
  texte(resume),
  // audience « user » : pour le moteur de rendu ; le modèle n'a pas besoin de relire ce qu'il vient d'écrire.
  {type: 'resource', annotations: {audience: ['user']},
    resource: {uri: uriSurface(surfaceId), mimeType: TYPE_A2UI, text: JSON.stringify(messages)}},
]});

/** Une erreur de validation revient comme résultat d'outil (isError), avec code, chemin et composant fautif. */
const echec = e => {
  if (!(e instanceof ErreurA2ui)) throw e;
  return {isError: true, content: [texte({erreur: e.erreur})]};
};

export function creerServeurMcp(coeur) {
  const mcp = new McpServer({name: 'a2dsfr-essai-etape-0', version: '0.0.0'});

  mcp.registerTool('creer_surface', {
    description: 'Crée un écran à partir de toute la liste de composants, en un appel. Le composant racine a l’id « root ».',
    inputSchema: {surfaceId: z.string(), composants, donnees: z.record(z.unknown()).optional()},
  }, async ({surfaceId, composants, donnees}) => {
    try {
      const messages = coeur.creerSurface(surfaceId, composants, donnees);
      return succes(`Surface « ${surfaceId} » créée : ${composants.length} composants.`, surfaceId, messages);
    } catch (e) { return echec(e); }
  });

  mcp.registerTool('modifier_composants', {
    description: 'Remplace un ou plusieurs composants d’une surface, désignés par leur id. Chaque composant est donné en entier.',
    inputSchema: {surfaceId: z.string(), composants},
  }, async ({surfaceId, composants}) => {
    try {
      const messages = coeur.modifierComposants(surfaceId, composants);
      return succes(`Surface « ${surfaceId} » : ${composants.map(c => c.id).join(', ')} modifié(s).`, surfaceId, messages);
    } catch (e) { return echec(e); }
  });

  mcp.registerTool('lire_surface', {
    description: 'Rend l’état courant d’une surface : composants et données.',
    inputSchema: {surfaceId: z.string()},
    annotations: {readOnlyHint: true},
  }, async ({surfaceId}) => {
    const surface = coeur.lireSurface(surfaceId);
    return surface ? {content: [texte(surface)]}
      : {isError: true, content: [texte({erreur: {code: 'SURFACE_INCONNUE', surfaceId, message: `Aucune surface « ${surfaceId} ».`}})]};
  });

  mcp.registerTool('valider', {
    description: 'Contrôle une description complète contre le catalogue, sans l’appliquer.',
    inputSchema: {composants},
    annotations: {readOnlyHint: true},
  }, async ({composants}) => {
    const erreur = coeur.valider(composants);
    return {content: [texte(erreur ? {valide: false, erreur} : {valide: true})]};
  });

  mcp.registerResource('catalogue', URI_CATALOGUE,
    {title: 'Catalogue de composants', mimeType: 'application/json'},
    async uri => ({contents: [{uri: uri.href, mimeType: 'application/json', text: JSON.stringify(coeur.catalogue.toJson())}]}));

  mcp.registerResource('surface',
    new ResourceTemplate(uriSurface('{surfaceId}'), {
      list: async () => ({resources: coeur.surfaces.map(id => ({uri: uriSurface(id), name: id, mimeType: TYPE_A2UI}))}),
    }),
    {title: 'État d’une surface, en messages A2UI', mimeType: TYPE_A2UI},
    async (uri, {surfaceId}) => {
      const messages = coeur.instantane(surfaceId);
      if (messages.length === 0) throw new Error(`Aucune surface « ${surfaceId} ».`);
      return {contents: [{uri: uri.href, mimeType: TYPE_A2UI, text: JSON.stringify(messages)}]};
    });

  // Abonnements : McpServer ne les gère pas ; il faut passer par le serveur de bas niveau.
  const abonnements = new Set();
  mcp.server.registerCapabilities({resources: {subscribe: true}});
  mcp.server.setRequestHandler(SubscribeRequestSchema, async ({params}) => { abonnements.add(params.uri); return {}; });
  mcp.server.setRequestHandler(UnsubscribeRequestSchema, async ({params}) => { abonnements.delete(params.uri); return {}; });
  const oublier = coeur.ecouter((_messages, surfaceId) => {
    if (abonnements.has(uriSurface(surfaceId))) mcp.server.sendResourceUpdated({uri: uriSurface(surfaceId)}).catch(() => {});
  });
  mcp.server.onclose = oublier;
  return mcp;
}

/** Serveur HTTP : GET /a2ui/flux (SSE, messages A2UI) et POST /mcp (MCP « streamable HTTP », sans session). */
export function creerServeurHttp(coeur) {
  const ecouteurs = new Set();
  const envoyer = (res, messages) => res.write(`event: a2ui\ndata: ${JSON.stringify(messages)}\n\n`);
  coeur.ecouter(messages => { for (const res of ecouteurs) envoyer(res, messages); });

  return http.createServer(async (req, res) => {
    const {pathname} = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && pathname === '/a2ui/flux') {
      res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*'});
      res.write(': connecté\n\n');
      const instantane = coeur.instantane(); // un moteur de rendu qui arrive en retard reçoit l'état courant
      if (instantane.length) envoyer(res, instantane);
      ecouteurs.add(res);
      req.on('close', () => ecouteurs.delete(res));
    } else if (req.method === 'POST' && pathname === '/mcp') {
      // shortcut: sans session, un serveur MCP par requête (donc pas d'abonnements par HTTP) ; passer aux sessions si le chatbot en a besoin.
      const mcp = creerServeurMcp(coeur);
      const transport = new StreamableHTTPServerTransport({sessionIdGenerator: undefined});
      res.on('close', () => { transport.close(); mcp.close(); });
      await mcp.connect(transport);
      await transport.handleRequest(req, res);
    } else {
      res.writeHead(404).end();
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.A2UI_PORT ?? 5182);
  const coeur = new Coeur(process.env.A2UI_CATALOGUE ?? CATALOGUE_DE_BASE);
  creerServeurHttp(coeur).listen(port, '127.0.0.1', () =>
    console.error(`[a2dsfr-essai] pid ${process.pid} — SSE http://127.0.0.1:${port}/a2ui/flux — MCP http://127.0.0.1:${port}/mcp et stdio`)); // stderr : stdout est réservé à MCP
  await creerServeurMcp(coeur).connect(new StdioServerTransport());
  process.stdin.on('close', () => process.exit(0));
}
