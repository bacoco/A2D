# Étape 0 — chantier « Agent et MCP » : rapport

Rédigé le 13 décembre 2026. Dossier : `essais/etape-0/agent-mcp/`. Node 22.16, npm 10.9.
Paquets installés (versions figées, `--ignore-scripts`) : `@a2ui/agent` 0.4.0, `@a2ui/web_core` 0.18.0, `@modelcontextprotocol/sdk` 1.32.2, `zod` 3.25.76.

**Aucun modèle d'IA n'a été appelé.** Les « réponses de modèle » des essais sont des textes écrits à la main : elles prouvent ce que font les paquets, pas ce qu'écrit Albert.

Niveaux de preuve : **lu** (documentation ou code lu) · **observé** (vu dans la sortie d'un script exécuté) · **test** (test automatisé passé).

## Tout rejouer

```sh
cd essais/etape-0/agent-mcp
npm ci --ignore-scripts
npm test                 # 13 tests ; sortie gardée dans sorties/npm-test.txt, échanges bruts dans sorties/echanges-mcp.json
npm run explorations     # rejoue explorations/q*.mjs et réécrit sorties/q*.txt
```

`npm test` lance lui-même le serveur (`src/serveur.mjs`, port 5182) et l'arrête ; un test vérifie que le port est libéré.

| Fichier | Rôle |
| --- | --- |
| `src/coeur.mjs` (≈ 90 lignes) | État + validation, au-dessus de `RendererState` (`@a2ui/agent`). Aucun MCP. |
| `src/serveur.mjs` (≈ 140 lignes) | Serveur MCP (4 outils, 2 ressources, abonnements) + SSE + MCP par HTTP, un seul processus. |
| `test/serveur.test.mjs` | Client MCP en mémoire, par stdio et par HTTP ; écouteur SSE. |
| `explorations/q1…q4` | Un script par question ; sortie brute dans `sorties/`. |
| `catalogues-essai/sur-mesure.json` | Catalogue inventé de 4 composants (`Page`, `Section`, `Titre`, `Bouton`) pour essayer parents et enfants permis. |

## 1. Ce que fournit `@a2ui/agent` 0.4.0 — observé (`sorties/q1-agent.txt`)

- **Neutre** : ses seules dépendances sont `@a2ui/web_core` et `antlr4ng` ; aucun nom de fournisseur ni appel réseau dans son code (`sorties/q1-neutralite-grep.txt`). Il produit un texte de consignes et analyse un texte de réponse ; l'appel au modèle reste à notre charge.
- **Il ne contient aucun catalogue** (son README le dit). Le catalogue de base est dans `@a2ui/web_core` (question 4).
- **Consignes** pour le catalogue de base v1.0 : 20 489 caractères au format Express (`sorties/q1-consignes-express.txt`), 44 175 au format JSON direct (`sorties/q1-consignes-json-direct.txt`, qui recopie les schémas JSON entiers).
- **A2UI Express est dans ce paquet, et c'est son format par défaut.** Balises attendues : `<a2ui>…</a2ui>` pour Express, `<a2ui-json>…</a2ui-json>` pour le JSON direct.
- **Analyse** : `parseResponse(texte)` rend des parties `{type:'text'}` et `{type:'a2ui', a2ui:[messages]}`, déjà validées. En cas de faute, il lève `A2uiValidationError`, `ParseError` (JSON mal formé) ou `A2uiCompilationParseError` / `…ValidationError` (Express, avec ligne et colonne).
- **État entre deux tours** : `processor.createState()` ; un second texte `surface("s2", update=true)` a produit un `updateComponents` du seul composant changé.
- Aussi présents : `SkillGenerator` (fichiers `SKILL.md` de consignes — exécuté), lecture en flux `openStream`, `RendererToAgentMessageProcessor` pour les actions (les deux seulement lus).

```js
import {A2uiGenerator, CatalogConfig, DirectJsonFormatFactory, ExpressCompiler, readRendererCapabilities, validatePayload, RendererState} from '@a2ui/agent';
const config = CatalogConfig.fromPath(cheminDuCatalogueJson);            // v0.9 : ajouter (…, [], 'v0.9', catalogId)
const capacites = readRendererCapabilities({a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: [config.catalog.id]}}});
const express = new A2uiGenerator([config]).createProcessor(capacites);   // Express par défaut
const direct  = new A2uiGenerator([config]).createProcessor(capacites, new DirectJsonFormatFactory());
express.promptSnippet;                       // consignes à ajouter au message système
express.parseResponse(texteDuModele);        // → parties texte et A2UI
new ExpressCompiler([config.catalog]).compile('root = Column([t])\nt = Text("Bonjour")', 'id');  // sans balises
```

## 2. Valider sans modèle, dans Node — oui (observé : `sorties/q2-validation.txt`, `sorties/q2b-limites.txt` ; test : `npm test`)

Deux validateurs officiels, de sévérité différente :

- **A.** `validatePayload(catalogues, messages)` et `RendererState.commit(messages)` de `@a2ui/agent` : stricts. Ils lèvent une exception, que `mapErrorToRendererMessage` (`@a2ui/web_core/processing`) convertit en message `error` du protocole. **C'est la colonne A.**
- **B.** `new MessageProcessor([catalogue]).processMessagesWithErrors(messages)` de `@a2ui/web_core`, réglage par défaut : c'est le comportement d'un moteur de rendu, tolérant. Avec l'option `{validationConfig: STRICT_VALIDATION}`, il rend les mêmes codes que A.

| Cas | A — code et chemin | B — défaut |
| --- | --- | --- |
| Composant inconnu | `VALIDATION_FAILED` `/components/0/component` | **accepté** |
| Propriété inconnue | `VALIDATION_FAILED` `/components/0/couleur` | idem A |
| Valeur hors énumération | `VALIDATION_FAILED` `/components/0/variant` | idem A |
| Propriété obligatoire absente | `VALIDATION_FAILED` `/components/0/text` | idem A |
| Mauvais type (`text: 42`) | `VALIDATION_FAILED` `/components/0/text` | idem A |
| Parent non permis (catalogue sur mesure) | `UNALLOWED_PARENT` `/components/0` | idem A |
| Enfant non permis (catalogue sur mesure) | `UNALLOWED_CHILD` `/components/0/children/0` | idem A |
| Enfant inexistant | `INTEGRITY_ERROR`, **sans chemin** | **accepté** |
| Pas de composant `root` | `INTEGRITY_ERROR`, sans chemin | **accepté** |
| Composant orphelin à la création | `INTEGRITY_ERROR`, sans chemin | **accepté** |
| Cycle | `RECURSION_LIMIT_EXCEEDED`, sans chemin | **accepté** |
| `id` en double dans un message | `INTEGRITY_ERROR` `/components/2/id` | idem A |
| `id` avec tiret (`mon-titre`) | `VALIDATION_FAILED` `/components/1/id` | idem A |
| Catalogue inconnu | `VALIDATION_FAILED` `/` | `CATALOG_NOT_FOUND` |
| `version` absente, ou `v1.0`, ou `v0.9` sur un catalogue 1.0 | `VALIDATION_FAILED` `/` | idem A |
| Liaison `@path` vers une donnée absente | **accepté** | **accepté** |
| JSON mal formé | hors sujet : les validateurs reçoivent des objets. `DirectJsonParser` lève `ParseError` (`PARSE_ERROR`). Par MCP, des arguments hors du schéma de l'outil reviennent en résultat `isError` : « MCP error -32602: Input validation error… » (test). | |

Sur l'exception elle-même, les codes sont autres (`VALIDATION_ERROR`, `INTEGRITY_ERROR`, `RECURSION_ERROR`) : il faut passer par `mapErrorToRendererMessage` pour obtenir ceux du protocole.

**Ce que la validation officielle ne couvre pas, donc à écrire :**

1. **Le chemin désigne un rang dans le message envoyé** (`/components/0/variant`), pas l'`id` du composant. Ajouté dans `coeur.mjs` : `composantId` (3 lignes). Pour les erreurs sans chemin, l'`id` n'est que dans le texte du message.
2. **Un seul composant fautif est rapporté par appel** : avec trois fautes sur deux composants, seules les deux fautes du premier sont rendues (`sorties/q2b-limites.txt`, point 1).
3. Messages en anglais, parfois vagues (`Invalid input`, la même phrase répétée trois fois).
4. **Le catalogue lui-même n'est pas contrôlé au chargement** : `Catalog.fromJson` accepte un catalogue sans `catalogId`, avec une clé inconnue, avec un `$ref` qui ne mène nulle part (la propriété n'est alors plus contrôlée du tout : `texte: 42` passe), ou dont `allowedChildren` nomme un composant qui n'existe pas. Le schéma officiel `catalog_definition.json` passé dans Ajv attrape les deux premiers cas, pas les deux autres → un contrôle de cohérence du catalogue est à écrire.
5. **Pas de mise à jour partielle** : `component` est obligatoire et la définition entière est remplacée. Changer une seule propriété demande une fusion dans le cœur.
6. **Le protocole n'a aucun message pour retirer un composant.** Sorti de la liste des enfants de son parent, il reste dans l'état (et resterait dans le moteur de rendu) ; `{id, component: null}` est refusé (`sorties/q2b-limites.txt`, point 3). `retirer_composant` et `deplacer_composant` du plan sont à écrire, avec un choix à faire pour les orphelins.
7. Pas d'historique public (`annuler`, `versions`) : le journal d'annulation de `RendererState` ne vit que le temps d'une transaction (lu dans sa documentation).
8. Pas de fonction « relire l'arbre » : écrite dans `coeur.mjs` (`lireSurface`, 6 lignes ; attention, `@metadata` est rangé à part des autres propriétés).

## 3. Tenir l'état dans Node, sans DOM — oui (observé : `sorties/q3-etat.txt` ; test)

`typeof document` vaut `undefined` pendant l'essai. `MessageProcessor` (`@a2ui/web_core`) applique `createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface`, émet des événements (surface créée, composant modifié) et laisse relire l'arbre et les données. `RendererState` (`@a2ui/agent`) l'enveloppe et ajoute ce qu'il faut à un serveur : validation stricte et **tout ou rien** (après un refus, l'état relu est inchangé — observé et testé).

```js
const etat = new RendererState([catalogue]);
etat.commit(messages);                                     // valide puis applique ; lève une exception et ne change rien si refus
const surface = etat.getSurface('ecran');
[...surface.componentsModel.entries].map(([id, c]) => ({id, component: c.type, ...c.properties}));   // l'arbre
surface.dataModel.get('/');                                // les données
etat.transaction(e => { e.apply(m1); e.apply(m2); });      // plusieurs messages, tout ou rien
```

Observé aussi : un `surfaceId` déjà pris est refusé ; il peut être recréé après `deleteSurface` ; changer le type d'un composant existant est accepté.

## 4. Version du protocole, catalogue de base, format de catalogue — observé (`sorties/q4-protocole.txt`)

- `@a2ui/web_core` 0.18.0 déclare les versions 0.8, 0.9, 0.9.1 et 1.0. `@a2ui/agent` vise v0.9 et v1.0 ; il refuse de mêler un catalogue v0.9 et un catalogue v1.0.
- **Champ `version`** : `"1.0"` en v1.0 (`"v1.0"` est refusé) ; `"v0.9"` ou `"v0.9.1"` en v0.9 (`"0.9"` est refusé).
- **v1.0** : `createSurface` peut porter `components` et `dataModel` : un écran entier en un message. **v0.9 le refuse** (il faut `createSurface` puis `updateComponents`). `catalogId` est facultatif dans le schéma, mais sans lui les composants sont refusés.
- **v1.0** : les `id` sont des identifiants sans tiret (`fil_ariane`, pas `fil-ariane`).
- **Catalogue de base** : 18 composants et 14 fonctions, en v1.0 comme en v0.9. Fichier : `node_modules/@a2ui/web_core/src/v1_0/schemas/catalogs/basic/catalog.json` (JSON Schema 2020-12 ; hors des « exports » du paquet, donc à lire par son chemin). Même contenu en objet : `import {basicCatalog} from '@a2ui/web_core/catalogs/basic/v1'` (`toJson()` identique au fichier). `catalogId` : `https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json`.
- **Format de catalogue** (`…/v1_0/schemas/catalog_definition.json` ; pas d'équivalent en v0.9) :
  - `instructions` : oui, texte au premier niveau ; repris tel quel dans les consignes (observé).
  - `allowedParents` / `allowedChildren` : oui, par composant ; `"Surface"` désigne la racine. Le catalogue de base n'en déclare aucun. Contrôlés par les paquets (testé avec le catalogue sur mesure).
  - `metadata` : oui, au niveau du catalogue et du composant, mais **seul `metadata.extensions` est permis**, avec des clés en forme d'identifiant (`a2dsfr_role`).
  - `@checks` **n'est pas un champ du catalogue** : c'est une clé posée sur un composant dans un message (v1.0 ; `checks` en v0.9), pour 6 composants (`Button` et les 5 de saisie). De même `@catalogId`, `@accessibility`, `@metadata` (lus dans le schéma ; plusieurs catalogues par surface non essayé).

## 5. Ce que fournit le SDK MCP TypeScript 1.32.2 — test (`npm test`, `sorties/echanges-mcp.json`)

```js
import {McpServer, ResourceTemplate} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';            // paire liée, pour les tests
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
mcp.registerTool('creer_surface', {description, inputSchema: {surfaceId: z.string(), composants}}, async args => ({content: [...], isError}));
mcp.registerResource('surface', new ResourceTemplate('a2ui://surfaces/{surfaceId}', {list}), {mimeType}, async (uri, {surfaceId}) => ({contents: [...]}));
mcp.server.registerCapabilities({resources: {subscribe: true}});                    // les abonnements passent par le serveur de bas niveau
mcp.server.setRequestHandler(SubscribeRequestSchema, async ({params}) => { ...; return {}; });
mcp.server.sendResourceUpdated({uri});
```

- Outils : schéma d'entrée en Zod, publié en JSON Schema dans `tools/list` ; les arguments sont contrôlés par le SDK avant notre code.
- Ressources fixes et à gabarit ; **abonnements non gérés par `McpServer`** (5 lignes de bas niveau) ; notification `notifications/resources/updated` reçue par le client, puis plus rien après désabonnement.
- Transports essayés : en mémoire, stdio (processus réel), HTTP « streamable » sans session (un serveur MCP par requête, même état partagé).
- Ce SDK parle MCP jusqu'à la version `2025-11-25` (constante `LATEST_PROTOCOL_VERSION`).

## 6. Guide « A2UI over MCP » et article « A2UI and MCP Apps » — lu

Lus au travers d'un outil qui résume les pages : les formes ci-dessous sont à relire à la source avant de s'y fier. Le guide est à `https://a2ui.org/guides/a2ui-over-mcp/` (l'adresse avec `_` redirige). Il renvoie à une spécification normative, que le plan ne cite pas : `https://a2ui.org/specification/v1.0-mcp-extension-specification/`.

- Type MIME `application/a2ui+json` ; URI `a2ui://…` ; identifiant d'extension `org.a2ui/ui`.
- Une **ressource** (`resources/read`) porte le gabarit d'un écran : tableau `[createSurface, updateComponents]`.
- Un **résultat d'outil** porte un texte de repli, puis une ressource embarquée `{type:'resource', resource:{uri, mimeType:'application/a2ui+json', text:'[messages]'}}` ; `annotations.audience: ['user']` dit de ne pas la donner au modèle. La spécification ajoute `_meta["org.a2ui/ui"].messages` (messages pour l'interface seule) et donne un sens réservé à `structuredContent` : appliqué comme `updateDataModel` à la racine. Rien n'est appliqué si `isError`.
- Capacités du moteur de rendu : `capabilities.a2ui.rendererCapabilities` à l'initialisation (MCP 2025-11-25), ou sous `extensions["org.a2ui/ui"]` (MCP 2026-07-28).
- Retour des clics : outil réservé `a2ui_action` (`name`, `surfaceId`, `sourceComponentId`, `timestamp`, `context`), caché au modèle (`visibility: ['app']`) ; erreurs du rendu : outil `a2ui_error`.
- Article (17 juin 2026) : trois montages — A2UI dans les résultats d'un serveur MCP ; une MCP App (iframe) dans un composant A2UI ; un moteur A2UI dans une MCP App. Paquets cités : `@modelcontextprotocol/ext-apps`, `@a2ui/catalog-mcp`.

**Appliqué et testé dans l'exemple** : type MIME, URI `a2ui://surfaces/{id}`, résultat d'outil « texte + ressource embarquée » avec `audience`, ressource d'état lisible et réapplicable, erreur en `isError`, pas de `structuredContent`. **Observé** : le SDK 1.32.2 **efface** `capabilities.a2ui` (clé inconnue) ; seul `capabilities.extensions["org.a2ui/ui"]` arrive au serveur. **Non appliqué** : `a2ui_action`, `a2ui_error`, `_meta`.

## 7. Le canal vers le moteur de rendu — test (`processus réel…` dans `npm test`)

Essayé : le même processus sert MCP (stdio et `POST /mcp`) et diffuse en **SSE** sur `GET http://127.0.0.1:5182/a2ui/flux`. Un écouteur (un `fetch` de Node, pas un navigateur) reçoit après `creer_surface` puis `modifier_composants` exactement les messages du résultat d'outil ; rien après un refus ; un écouteur arrivé en retard reçoit l'état courant en un `createSurface` ; un appel fait par HTTP arrive aussi sur le flux.

| Option | Constat | Limite |
| --- | --- | --- |
| Messages dans le résultat d'outil (guide) | testé | Suffit quand **le chatbot est lui-même le client MCP** : il passe les messages à son moteur de rendu, sans autre canal. |
| SSE depuis le même processus | testé (écouteur Node) | Nécessaire quand celui qui affiche n'est pas le client MCP (autre agent, autre fenêtre). Sens unique. |
| Notifications de ressources MCP | testé en mémoire | Dit seulement « a changé » : il faut relire toute la surface. Demande une session ; absent de notre HTTP sans session. |
| MCP Apps | lu, non essayé | Demande un hôte compatible ; `@modelcontextprotocol/ext-apps` 2.0.4 exige les paquets MCP v2. |

**Recommandation** : résultat d'outil au format du guide comme voie première ; flux SSE du même processus pour tout autre spectateur ; la ressource `a2ui://surfaces/{id}` pour l'état complet. Retour des clics par l'outil `a2ui_action` (à essayer).

## Surprises pour `docs/etude.md` et `docs/plan.md`

1. `@a2ui/web_core` seul, par défaut, **laisse passer** composant inconnu, enfant inexistant, racine absente, cycle. La validation stricte vient de `@a2ui/agent` (`RendererState`, `validatePayload`). Le cœur dépend donc des deux paquets.
2. Les erreurs ne portent pas toutes un chemin, et le chemin est un rang, pas un `id` (§ 2).
3. Pas de message pour retirer un composant, pas de mise à jour partielle (§ 2, points 5 et 6).
4. `@checks` n'est pas un champ de catalogue ; `metadata` n'admet que `extensions` : la « correspondance avec le design réel » du plan doit aller dans `metadata.extensions.<clé>` (§ 4).
5. Le format de catalogue avec `instructions`, parents et enfants permis n'a de schéma qu'en **v1.0** ; les codes `UNALLOWED_*` ne sortent qu'en v1.0 (lu dans `message-error-mapper.js`).
6. Une spécification « extension MCP d'A2UI » existe, avec des outils réservés et un sens réservé pour `structuredContent`.
7. **SDK MCP** : `@modelcontextprotocol/sdk` 1.32.2 est bien la dernière version de ce paquet (modifié le 23 octobre 2026), mais npm publie aussi `@modelcontextprotocol/server`, `client` et `core` en **2.5.0** (8 décembre 2026) — `sorties/00-npm-view-mcp-v2.txt`. Le choix entre les deux lignes est à faire ; seule la 1.32.2 a été essayée.
8. `npm audit` signale une faille « haute », sans correctif, dans `zod` < 4.6.6 (mémoire épuisée sur de très grandes collections), dont dépend `@a2ui/web_core` (`sorties/00-npm-audit.txt`) → borner la taille des entrées des outils.
9. `@a2ui/agent` casse son API à chaque version mineure (son `CHANGELOG.md`, lu) : garder les versions figées.

## Non vérifié

- Qu'un modèle (Albert) suive les consignes générées : aucun modèle appelé.
- `@a2ui/react` et tout affichage ; un `EventSource` de navigateur sur le flux SSE (`Access-Control-Allow-Origin: *` est posé, non essayé).
- Lecture en flux, `RendererToAgentMessageProcessor`, fonctions d'agent, plusieurs catalogues par surface, catalogue v0.9 sur mesure.
- `updateDataModel` et `deleteSurface` par un outil MCP (vus seulement au niveau de `RendererState`).
- SDK MCP v2, MCP Apps, `@a2ui/catalog-mcp`, sessions HTTP, authentification, un vrai hôte MCP (Claude Desktop ou autre).
- Les formes exactes du guide et de la spécification face à un hôte A2UI réel ; les pages n'ont été lues qu'au travers de résumés.
- Le comportement sur de grandes surfaces (temps, mémoire).
