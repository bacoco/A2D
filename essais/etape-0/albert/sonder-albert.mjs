#!/usr/bin/env node
// Sonde une API compatible OpenAI (Albert par défaut) : modèles, appels d'outils,
// sortie JSON contrainte, image en entrée, limites de débit.
// La clé n'est jamais écrite : tout ce qui sort (écran, fichiers) passe par masquer().
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import OpenAI from 'openai';
import { VERSION as VERSION_SDK } from 'openai/version';

const CLE = process.env.ALBERT_API_KEY;
if (!CLE) {
  console.error(
    "Arrêt : la variable d'environnement ALBERT_API_KEY est absente.\n" +
      "Aucune requête n'a été envoyée. Voir LISEZMOI.md pour lancer l'essai réel."
  );
  process.exit(2);
}
const masquer = (texte) => String(texte).split(CLE).join('[CLÉ MASQUÉE]');
const dire = (texte) => console.log(masquer(texte));

// Adresse documentée : https://guides.ia.numerique.gouv.fr/albert-api/prise-en-main/readme (lu le 13/12/2026)
const BASE = (process.env.ALBERT_BASE_URL || 'https://albert.api.etalab.gouv.fr')
  .replace(/\/+$/, '')
  .replace(/\/v1$/, '');
const SIMULE = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(BASE).hostname);
if (!SIMULE && !BASE.startsWith('https://')) {
  console.error(`Arrêt : ${masquer(BASE)} n'est pas en https. La clé ne part pas en clair sur le réseau.`);
  process.exit(2);
}

const DATE = new Date().toISOString();
// Les sorties simulées et réelles ne se mélangent jamais : le dossier dépend de l'adresse visée.
const DOSSIER = new URL(
  SIMULE ? './sorties/simule/' : `./sorties/reel/${DATE.replace(/[:.]/g, '-')}/`,
  import.meta.url
);
const AVERTISSEMENT = SIMULE
  ? `ESSAI CONTRE UN MODÈLE SIMULÉ (faux serveur local ${BASE}). CE N'EST PAS UN RÉSULTAT D'ALBERT.`
  : `Essai réel contre ${BASE}.`;
const DELAI_MS = 120_000;
// Marge large : la documentation prévient que les jetons de raisonnement consomment max_tokens.
const MAX_TOKENS = 2048;

const ecrire = (nom, contenu) => writeFileSync(new URL(nom, DOSSIER), masquer(contenu));

async function appel(methode, chemin, corps) {
  const debut = performance.now();
  const ms = () => Math.round(performance.now() - debut);
  try {
    const r = await fetch(BASE + chemin, {
      method: methode,
      headers: { Authorization: `Bearer ${CLE}`, ...(corps && { 'Content-Type': 'application/json' }) },
      body: corps && JSON.stringify(corps),
      signal: AbortSignal.timeout(DELAI_MS),
    });
    const texte = await r.text();
    let reponse;
    try {
      reponse = JSON.parse(texte);
    } catch {
      reponse = texte.slice(0, 2000);
    }
    // Seuls ces en-têtes de RÉPONSE sont gardés ; aucun en-tête de requête n'est jamais enregistré.
    const entetes = Object.fromEntries(
      [...r.headers].filter(([nom]) => /^(x-ratelimit-.*|retry-after|x-request-id)$/.test(nom))
    );
    return { statut: r.status, ms: ms(), entetes, reponse };
  } catch (e) {
    return { statut: 0, ms: ms(), erreur: `${e.name}: ${e.message}` };
  }
}

// --- Ce qu'on demande aux modèles -------------------------------------------------------------

const SCHEMA_SURFACE = {
  type: 'object',
  properties: {
    surfaceId: { type: 'string' },
    titre: { type: 'string' },
    composants: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, type: { type: 'string' } },
        required: ['id', 'type'],
        additionalProperties: false,
      },
    },
  },
  required: ['surfaceId', 'titre', 'composants'],
  additionalProperties: false,
};
const OUTIL = {
  type: 'function',
  function: {
    name: 'creer_surface',
    description: 'Crée un écran à partir de la liste de ses composants.',
    parameters: SCHEMA_SURFACE,
  },
};
const DEMANDE = {
  role: 'user',
  content:
    "Crée l'écran d'accueil : identifiant « accueil », titre « Accueil », deux composants " +
    '(id « titre » de type « Texte », id « valider » de type « Bouton »).',
};
const CONSIGNE_JSON = {
  role: 'system',
  content:
    'Réponds uniquement par un objet JSON avec les clés surfaceId (chaîne), titre (chaîne) et ' +
    'composants (liste d’objets ayant id et type).',
};

function pngRouge(cote = 64) {
  const morceau = (type, donnees) => {
    const corps = Buffer.concat([Buffer.from(type), donnees]);
    const taille = Buffer.alloc(4);
    taille.writeUInt32BE(donnees.length);
    const somme = Buffer.alloc(4);
    somme.writeUInt32BE(crc32(corps));
    return Buffer.concat([taille, corps, somme]);
  };
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(cote, 0);
  entete.writeUInt32BE(cote, 4);
  entete.set([8, 2, 0, 0, 0], 8); // 8 bits, RVB
  const ligne = Buffer.concat([Buffer.from([0]), Buffer.alloc(cote * 3).map((_, i) => (i % 3 === 0 ? 255 : 0))]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    morceau('IHDR', entete),
    morceau('IDAT', deflateSync(Buffer.concat(Array(cote).fill(ligne)))),
    morceau('IEND', Buffer.alloc(0)),
  ]);
}

const message = (r) => r.reponse?.choices?.[0]?.message;
const texteNonVide = (r) => typeof message(r)?.content === 'string' && message(r).content.trim() !== '';
const estUneSurface = (o) =>
  typeof o?.surfaceId === 'string' &&
  typeof o?.titre === 'string' &&
  Array.isArray(o?.composants) &&
  o.composants.every((c) => typeof c?.id === 'string' && typeof c?.type === 'string');
function jsonOuNul(texte) {
  try {
    return JSON.parse(texte);
  } catch {
    return null;
  }
}
const appelOutilValide = (r) => {
  const a = message(r)?.tool_calls?.[0]?.function;
  return a?.name === 'creer_surface' && estUneSurface(jsonOuNul(a.arguments));
};
const contenuEstUneSurface = (r) => estUneSurface(jsonOuNul(message(r)?.content));

// Chaque essai : le corps de la requête (en plus de model et max_tokens) et le critère de réussite.
// `si` : l'essai ne part que si la condition est vraie (sinon « non essayé »).
const ESSAIS = [
  {
    nom: 'simple',
    corps: () => ({ messages: [{ role: 'user', content: 'Réponds par le seul mot : bonjour' }] }),
    reussi: texteNonVide,
  },
  {
    nom: 'outil',
    // tool_choice explicite : la documentation dit qu'un modèle n'appelle rien sans « auto ».
    corps: () => ({ messages: [DEMANDE], tools: [OUTIL], tool_choice: 'auto' }),
    reussi: appelOutilValide,
  },
  {
    nom: 'retour_outil',
    si: (faits) => message(faits.outil)?.tool_calls?.length > 0,
    corps: (faits) => {
      const m = message(faits.outil);
      return {
        messages: [
          DEMANDE,
          { role: 'assistant', content: m.content ?? '', tool_calls: m.tool_calls },
          { role: 'tool', tool_call_id: m.tool_calls[0].id, content: '{"ok":true,"surfaceId":"accueil"}' },
        ],
        tools: [OUTIL],
        tool_choice: 'auto',
      };
    },
    reussi: texteNonVide,
  },
  {
    nom: 'json_schema',
    corps: () => ({
      messages: [CONSIGNE_JSON, DEMANDE],
      response_format: { type: 'json_schema', json_schema: { name: 'surface', strict: true, schema: SCHEMA_SURFACE } },
    }),
    reussi: contenuEstUneSurface,
  },
  {
    nom: 'json_object',
    corps: () => ({ messages: [CONSIGNE_JSON, DEMANDE], response_format: { type: 'json_object' } }),
    reussi: contenuEstUneSurface,
  },
  {
    nom: 'image',
    corps: () => ({
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'De quelle couleur est cette image ? Réponds par un seul mot, en français.' },
            { type: 'image_url', image_url: { url: `data:image/png;base64,${pngRouge().toString('base64')}` } },
          ],
        },
      ],
    }),
    // « rouge » prouve que le modèle a vu l'image ; un HTTP 200 seul ne le prouve pas.
    reussi: (r) => /rouge|red/i.test(message(r)?.content ?? ''),
  },
];

const verdict = (r, reussi) =>
  r.statut === 0
    ? 'erreur réseau'
    : r.statut !== 200
      ? `refusé (HTTP ${r.statut})`
      : reussi(r)
        ? 'oui'
        : 'HTTP 200, critère non rempli';

// --- Déroulé ------------------------------------------------------------------------------------

mkdirSync(DOSSIER, { recursive: true });
dire(AVERTISSEMENT);

const modeles = await appel('GET', '/v1/models');
if (modeles.statut !== 200 || !Array.isArray(modeles.reponse?.data)) {
  ecrire('modeles.json', JSON.stringify(modeles, null, 2));
  console.error(masquer(`Arrêt : GET /v1/models a répondu ${modeles.statut || modeles.erreur}. Voir modeles.json.`));
  process.exit(1);
}
const limites = await appel('GET', '/v1/limits');
ecrire('modeles.json', JSON.stringify(modeles, null, 2));
ecrire('limites.json', JSON.stringify(limites, null, 2));

const sdk = new OpenAI({ baseURL: `${BASE}/v1`, apiKey: CLE, maxRetries: 0, timeout: DELAI_MS });
let listeParSdk;
try {
  listeParSdk = `oui (${(await sdk.models.list()).data.length} modèles)`;
} catch (e) {
  listeParSdk = `non (${e.status ?? e.name})`;
}

// `image-text-to-text` est annoncé déprécié mais encore cité par la documentation : on le garde.
const TYPES_CONVERSATION = ['text-generation', 'image-text-to-text'];
const lignes = [];
const brut = [];
// shortcut: requêtes en série et sans nouvel essai après un 429 ; à revoir si une limite coupe l'essai en route.
for (const modele of modeles.reponse.data) {
  const ligne = { modele, verdicts: {} };
  lignes.push(ligne);
  if (!TYPES_CONVERSATION.includes(modele.type)) continue;
  const faits = {};
  const noter = (essai, requete, r, v) => {
    ligne.verdicts[essai] = `${v} · ${(r.ms / 1000).toFixed(1)} s`;
    brut.push({ modele: modele.id, essai, verdict: v, requete, ...r });
    dire(`${modele.id} · ${essai} → ${v} (${r.ms} ms)`);
  };
  for (const essai of ESSAIS) {
    if (essai.si && !essai.si(faits)) {
      ligne.verdicts[essai.nom] = 'non essayé';
      continue;
    }
    const requete = { model: modele.id, max_tokens: MAX_TOKENS, ...essai.corps(faits) };
    const r = (faits[essai.nom] = await appel('POST', '/v1/chat/completions', requete));
    noter(essai.nom, requete, r, verdict(r, essai.reussi));
  }
  // Le même appel d'outil, par le SDK `openai` officiel (ce que fera le chatbot).
  const requete = { model: modele.id, max_tokens: MAX_TOKENS, messages: [DEMANDE], tools: [OUTIL], tool_choice: 'auto' };
  const debut = performance.now();
  let r;
  try {
    r = { statut: 200, reponse: await sdk.chat.completions.create(requete) };
  } catch (e) {
    r = { statut: e.status ?? 0, erreur: `${e.name}: ${e.message}` };
  }
  r.ms = Math.round(performance.now() - debut);
  noter('outil_par_sdk', requete, r, verdict(r, appelOutilValide));
}

// --- Écriture -----------------------------------------------------------------------------------

const limitesDe = (id) => {
  const l = limites.reponse?.data?.find?.((x) => x.model === id)?.limits;
  return l ? l.map((x) => `${x.type} ${x.value ?? 'illimité'}`).join(' · ') : 'inconnu';
};
const COLONNES = [...ESSAIS.map((e) => e.nom), 'outil_par_sdk'];
const tableau = [
  `# Sonde d'une API compatible OpenAI — ${DATE}`,
  '',
  `**${AVERTISSEMENT}**`,
  '',
  `- Adresse : \`${BASE}\` — chemins \`/v1/models\`, \`/v1/limits\`, \`/v1/chat/completions\`, en-tête \`Authorization: Bearer\` (clé jamais écrite).`,
  `- Liste des modèles par le SDK \`openai\` ${VERSION_SDK} : ${listeParSdk}.`,
  `- \`GET /v1/limits\` : HTTP ${limites.statut || limites.erreur} (brut dans \`limites.json\`).`,
  `- Niveau de preuve : ${SIMULE ? 'simulé' : 'comportement observé'}. Sorties brutes : \`sorties-brutes.json\`, \`modeles.json\`.`,
  '',
  `| modèle | type | contexte | limites | ${COLONNES.join(' | ')} |`,
  `|${' --- |'.repeat(4 + COLONNES.length)}`,
  ...lignes.map(
    ({ modele: m, verdicts }) =>
      `| \`${m.id}\` | ${m.type} | ${m.max_context_length ?? 'inconnu'} | ${limitesDe(m.id)} | ` +
      `${COLONNES.map((c) => verdicts[c] ?? '—').join(' | ')} |`
  ),
  '',
  'Lecture des colonnes (une requête par case, sans nouvel essai) :',
  '',
  '- `simple` : une réponse texte non vide.',
  '- `outil` : `tools` + `tool_choice: "auto"` ; « oui » si le modèle appelle `creer_surface` avec des arguments JSON conformes au schéma.',
  "- `retour_outil` : le résultat de l'outil est renvoyé (rôle `tool`) ; « oui » si le modèle conclut par un texte. « non essayé » s'il n'y a pas eu d'appel d'outil.",
  '- `json_schema`, `json_object` : `response_format` ; « oui » si le contenu est un JSON conforme au schéma.',
  "- `image` : un PNG rouge de 64 px en `image_url` ; « oui » si la réponse dit « rouge » (le modèle a vu l'image).",
  '- `outil_par_sdk` : le même appel d\'outil, envoyé par le SDK `openai` officiel.',
  '- « HTTP 200, critère non rempli » : la requête est acceptée mais la réponse ne fait pas ce qui est demandé.',
  '- « — » : modèle hors conversation (embeddings, audio, OCR…), listé sans essai.',
  '',
].join('\n');

ecrire('tableau.md', tableau);
ecrire(
  'sorties-brutes.json',
  JSON.stringify({ avertissement: AVERTISSEMENT, date: DATE, adresse: BASE, sdk_openai: VERSION_SDK, essais: brut }, null, 2)
);
dire(`\n${tableau}\nSorties écrites dans ${DOSSIER.pathname}`);
