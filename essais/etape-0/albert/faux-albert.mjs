#!/usr/bin/env node
// Faux serveur local compatible OpenAI, à réponses figées. CE N'EST PAS ALBERT.
// Il sert seulement à prouver que sonder-albert.mjs fonctionne de bout en bout sans clé réelle.
// Il n'écrit rien : ni journal, ni en-tête reçu.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export const PORT = 5184;

const SURFACE = { surfaceId: 'accueil', titre: 'Accueil', composants: [{ id: 'titre', type: 'Texte' }, { id: 'valider', type: 'Bouton' }] };
const MODELES = [
  { id: 'simule-complet', type: 'text-generation', max_context_length: 8192 },
  { id: 'simule-texte-seul', type: 'text-generation', max_context_length: 4096 },
  { id: 'simule-limite', type: 'text-generation', max_context_length: 4096 },
  { id: 'simule-embeddings', type: 'text-embeddings-inference', max_context_length: 512 },
].map((m) => ({ object: 'model', created: 0, owned_by: 'faux-albert', aliases: [], ...m }));

const aUneImage = (corps) =>
  corps.messages.some((m) => Array.isArray(m.content) && m.content.some((p) => p.type === 'image_url'));

// Rend [statut, corps JSON] pour une demande de conversation.
function converser(corps) {
  const texte = (content) => [200, reponse({ role: 'assistant', content }, 'stop')];
  const reponse = (message, finish_reason) => ({
    id: 'chatcmpl-simule',
    object: 'chat.completion',
    created: 0,
    model: corps.model,
    choices: [{ index: 0, message, finish_reason }],
    usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
  });
  switch (corps.model) {
    case 'simule-limite':
      return [429, { detail: 'Limite de requêtes par minute dépassée (réponse simulée).' }];
    case 'simule-texte-seul':
      // Un modèle qui n'accepte ni schéma ni image, et qui ignore les outils.
      if (corps.response_format?.type === 'json_schema') return [400, { detail: 'json_schema non pris en charge (réponse simulée).' }];
      if (aUneImage(corps)) return [422, { detail: 'Image non prise en charge (réponse simulée).' }];
      return texte('bonjour, je ne réponds qu’en texte (réponse simulée)');
    case 'simule-complet':
      if (corps.messages.at(-1).role === 'tool') return texte('La surface est créée (réponse simulée).');
      if (corps.response_format) return texte(JSON.stringify(SURFACE));
      if (aUneImage(corps)) return texte('rouge (réponse simulée)');
      if (corps.tools) {
        const appel = { id: 'call_simule1', type: 'function', function: { name: corps.tools[0].function.name, arguments: JSON.stringify(SURFACE) } };
        return [200, reponse({ role: 'assistant', content: null, tool_calls: [appel] }, 'tool_calls')];
      }
      return texte('bonjour (réponse simulée)');
    default:
      return [404, { detail: `Model ${corps.model} not found.` }];
  }
}

export function creerFauxAlbert() {
  let recues = 0;
  let authentifiees = 0;
  const serveur = createServer(async (req, res) => {
    recues += 1;
    const envoyer = (statut, corps, entetes = {}) =>
      res.writeHead(statut, { 'content-type': 'application/json', 'x-request-id': 'simule', ...entetes }).end(JSON.stringify(corps));
    try {
      const chemin = new URL(req.url, 'http://x').pathname;
      if (chemin === '/health') return envoyer(200, { status: 'ok' });
      // Même réponse que celle observée sur Albert sans clé (sorties/sans-cle/).
      if (!/^Bearer \S+$/.test(req.headers.authorization ?? '')) {
        return envoyer(401, { detail: 'Not authenticated' }, { 'www-authenticate': 'Bearer' });
      }
      authentifiees += 1;
      if (req.method === 'GET' && chemin === '/v1/models') return envoyer(200, { object: 'list', data: MODELES });
      if (req.method === 'GET' && chemin === '/v1/limits') {
        const limits = [{ type: 'rpm', value: 60, remaining: 59 }, { type: 'tpm', value: null, remaining: 0 }];
        return envoyer(200, { object: 'list', data: MODELES.map((m, i) => ({ object: 'model_limits', router_id: i, model: m.id, limits })) });
      }
      if (req.method === 'POST' && chemin === '/v1/chat/completions') {
        let recu = '';
        for await (const bout of req) recu += bout;
        const [statut, corps] = converser(JSON.parse(recu));
        return envoyer(statut, corps, {
          'x-ratelimit-limit-requests': '60',
          'x-ratelimit-remaining-requests': statut === 429 ? '0' : '59',
          'x-ratelimit-reset-requests': '49s',
        });
      }
      envoyer(404, { detail: 'Not Found' });
    } catch (e) {
      envoyer(400, { detail: `Requête illisible : ${e.message}` });
    }
  });
  serveur.requetesRecues = () => recues;
  serveur.requetesAuthentifiees = () => authentifiees;
  return serveur;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  creerFauxAlbert().listen(PORT, '127.0.0.1', () =>
    console.log(`Faux Albert (modèle SIMULÉ, pas Albert) sur http://127.0.0.1:${PORT} — PID ${process.pid}, Ctrl+C pour arrêter.`)
  );
}
