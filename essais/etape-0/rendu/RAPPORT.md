# Chantier « Rendu » — étape 0 — rapport

Exécuté le 13 décembre 2026, Node 22.16.0, npm 10.9.2, React 19.3.1. Dossier : `essais/etape-0/rendu/`.
Paquets essayés : `@a2ui/react` 0.17.1, `@a2ui/web_core` 0.18.0, `@copilotkit/a2ui-renderer` 1.92.1 (qui embarque `@a2ui/web_core` 0.15.0).

**Niveaux de preuve.** « lu » = code ou README du paquet dans `node_modules` ; « test exécuté » = test vitest passé (jsdom) ; « comportement observé » = vu dans un vrai navigateur (Chrome piloté par `agent-browser` 0.28.0) ou dans une sortie de commande.
La documentation en ligne (a2ui.org) **n'a pas été relue** pour ce chantier : tout vient des paquets installés et de leur exécution.

## Reproduire
```bash
cd essais/etape-0/rendu
npm ci --ignore-scripts   # non rejoué tel quel : l'installation d'origine est `npm install --ignore-scripts --save-exact` (sorties/01, 02)
npm test          # 47 tests, 7 fichiers            → sorties/10-tests-vitest.txt, 11-tests-journaux.txt
npm run types     # tsc --noEmit                     → sorties/06-tsc.txt
npm run dev       # http://localhost:5181/ (LOCAL)   → scénario navigateur : sorties/09-navigateur.txt
```

Le serveur de l'essai a été arrêté (port 5181 libre, constaté). L'adresse ci-dessus est locale ; rien n'est déployé.

## Recommandation
- **Moteur : `@a2ui/react` 0.17.1 + `@a2ui/web_core` 0.18.0**, pas CopilotKit (raisons en question 7).
- **Protocole : A2UI `1.0`**, catalogue déclaré en `'1.0'` (raisons en question 2). À croiser avec le chantier « Agent et MCP » : je n'ai pas vérifié quelle version `@a2ui/agent` écrit.

## Réponses

### 1. Déclarer un catalogue sur mesure et ses composants React — test exécuté

Fichiers : `src/catalogue-neutre.tsx` (Page, Texte, Bouton, ChampSaisie), `tests/q1-catalogue.test.tsx`.

```tsx
import {z} from 'zod';                                   // zod 3 (le paquet exige ^3.25.76)
import {Catalog} from '@a2ui/web_core';
import {CommonSchemas, RequiredV1Point0Implementation} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';

const BoutonApi = {                                      // le contrat : nom + schéma Zod (+ règles)
  name: 'Bouton',
  schema: z.object({libelle: CommonSchemas.DynamicString, action: CommonSchemas.Action}).strict(),
  // allowedParents: ['Page'], allowedChildren: [...]    // facultatifs ; 'Surface' = parent de la racine
};
const Bouton = createComponentImplementation(BoutonApi, ({props}) => (
  <button onClick={() => props.action()}>{props.libelle}</button>
));
const catalogue = new Catalog('https://…/catalogue.json', '1.0',
  [Page, Texte, Bouton, ChampSaisie], [RequiredV1Point0Implementation], {instructions: '…', title: '…'});
```

Ce que le composant reçoit (`{props, buildChild, accessibilityRef, validationErrorsRef, context}`) :

- **Propriétés déjà résolues** : un `DynamicString` lié par `{'@path': '/nom'}` arrive comme la chaîne `'Ada'` ; le moteur ajoute un setter par propriété liable (`props.setValeur('x')` écrit dans le modèle de données) ; une `Action` arrive comme une fonction prête à appeler.
- **Enfants** : une `ChildList` arrive comme un tableau de **jetons opaques** (`'a2ui-n2'`, pas les `id` du message) à passer à `buildChild(jeton)` ; pour une liste liée aux données (`{componentId, path}`), un `{id, basePath}` par élément, à passer à `buildChild(id, basePath)`.
- **`@checks`** : si le message en porte, `props.isValid` et `props.validationErrors` sont fournis.
- Variante sans résolution automatique : `createBinderlessComponentImplementation(api, ({context}) => …)` (propriétés brutes dans `context.componentModel.properties`).

### 2. Version du protocole — test exécuté (`tests/q2-versions.test.tsx`)

`web_core` 0.18.0 accepte **quatre** versions : 0.8, 0.9, 0.9.1, 1.0 (`SUPPORTED_PROTOCOL_VERSIONS`). Un catalogue est lié à une version : un catalogue `'1.0'` refuse les messages `v0.9` et `v0.9.1`.

Forme exacte acceptée en 1.0 (le champ `version` vaut exactement `"1.0"` ; absent, `"v1.0"` ou clé inconnue → refus) :

```json
{"version":"1.0","createSurface":{"surfaceId":"s","catalogId":"https://…/catalogue.json"}}
{"version":"1.0","updateComponents":{"surfaceId":"s","components":[{"id":"root","component":"Page","enfants":["t1"]},{"id":"t1","component":"Texte","texte":{"@path":"/message"}}]}}
{"version":"1.0","updateDataModel":{"surfaceId":"s","path":"/message","value":"Bonjour"}}
{"version":"1.0","deleteSurface":{"surfaceId":"s"}}
```

En 1.0, `createSurface` accepte aussi `components` et `dataModel` (tout l'écran en un message ; test) ; `catalogId` y est facultatif et `theme` refusé (test) ; `sendDataModel` et `metadata` existent dans le schéma (lu, non essayés).

**Pourquoi 1.0 plutôt que 0.9.x** :

| Point | 1.0 | 0.9 / 0.9.1 | Preuve |
| --- | --- | --- | --- |
| Champ `version` | `"1.0"` | `"v0.9"` / `"v0.9.1"` | test |
| Liaison de données | `{"@path": …}` | `{"path": …}` (`@path` refusé) | test |
| Contrôles | `@checks` | `checks` | lu (schémas) |
| Code d'erreur parent/enfant | `UNALLOWED_PARENT`, `UNALLOWED_CHILD` | la règle s'applique mais sort en `VALIDATION_FAILED` | test |
| Catalogue par composant (`@catalogId`) | oui | non | test en 1.0 ; lu pour 0.9 |
| Écran complet dans `createSurface` | oui | non | test en 1.0 ; lu pour 0.9 |

Le README de `@a2ui/react` donne tous ses exemples en 1.0. **Réserve** : `docs/etude.md` rapporte que le guide en ligne classe la 1.0 « candidate » ; non revérifié ici.

### 3. Injecter des messages, recevoir les actions — test exécuté + comportement observé

Le paquet ne fournit **aucun transport** (ni SSE ni WebSocket) : on appelle `processMessages` depuis son propre code. Fichiers : `src/moteur.ts`, `src/App.tsx`, `serveur-essai.ts`, `tests/q3-injection-actions.test.tsx`.

```ts
const moteur = new MessageProcessor([catalogue], undefined, {
  validationConfig: {...STRICT_VALIDATION, allowOrphanComponents: true},
  outboundListener: m => fetch('/action', {method: 'POST', body: JSON.stringify(m)}),
  unifiedOutbound: true,       // actions ET erreurs sortent en enveloppes du protocole
  reportErrorsOnly: true,      // une erreur est signalée, pas levée
});
new EventSource('/flux').onmessage = e => moteur.processMessages(JSON.parse(e.data));
// Affichage : <A2uiSurface surface={moteur.getSurface('s')} /> ; onSurfaceCreated / onSurfaceDeleted pour suivre la liste.
```

`processMessages` accepte un message, un tableau, ou `{messages: […]}`. Un clic produit, sur `outboundListener` :

```json
{"version":"1.0","action":{"name":"envoyer","surfaceId":"a","sourceComponentId":"b1","timestamp":"2026-12-13T07:57:45.489Z","context":{"nom":"Ada"}}}
```

Deux autres canaux donnent le même contenu sans enveloppe : le 2e argument du constructeur et `surface.onAction.subscribe`.
**Observé dans le navigateur** : messages reçus par SSE → deux surfaces affichées ; saisie « Ada » ; clic → `POST /action` → le serveur répond par SSE avec un seul composant (`t1`) et une valeur (`/nom`) → l'écran change. Journal du serveur : `sorties/serveur-essai.jsonl` ; captures : `sorties/capture-1-initial.png`, `capture-2-apres-action.png`, `capture-3-apres-erreur.png`. Aucune erreur de page.

### 4. Mise à jour ciblée — test exécuté (`tests/q4-mise-a-jour-ciblee.test.tsx`) + observé

Oui : renvoyer **un** composant par son `id` laisse les autres intacts. Preuves, après remplacement de `t1` seul :

- le champ voisin est le **même nœud du DOM**, garde son **texte saisi** (état local React) et le **focus** ; 1 montage, 0 démontage, **aucun nouveau rendu** du voisin ;
- toutes les mutations du DOM (`MutationObserver`) sont à l'intérieur de `t1` (une seule : le texte du `<p>`) ;
- même constat dans le navigateur (`memeNoeudChamp: true`, `focusSurChamp: true`, `sorties/09-navigateur.txt`, étape 4).

Autres faits testés : `updateDataModel` sur un chemin ne touche que le composant lié ; remplacer un composant **par lui-même** (même type) garde son état local ; **changer son type** le recrée ; ajouter (parent + nouveau composant dans le même message) et réordonner ne remontent pas les voisins ; un message `updateComponents` est **atomique** (un composant fautif annule tout le message).
La mise à jour est un **remplacement complet** : sans `component`, ou sans une propriété requise, elle est refusée.

### 5. Erreurs et format de catalogue — test exécuté (`tests/q5-erreurs.test.tsx`)

`allowedParents`, `allowedChildren`, `instructions` et `@checks` **existent** : `catalogue.toJson()` les écrit dans un document de catalogue 1.0, et le moteur les applique.

| Cas | Code sortant | `path` |
| --- | --- | --- |
| Composant inconnu (validation stricte) | `VALIDATION_FAILED` | `/components/0/component` |
| Propriété invalide (une seule) | `VALIDATION_FAILED` | `/components/1/action` |
| Propriétés invalides (plusieurs) | `VALIDATION_FAILED` | `/components/0` (détail par champ ailleurs, voir ci-dessous) |
| Parent non permis | `UNALLOWED_PARENT` | `/components/1` |
| Enfant non permis | `UNALLOWED_CHILD` | `/components/1/enfants/0` |
| Référence absente, orphelin, surface inconnue ou en double | `INTEGRITY_ERROR` | — |
| `catalogId` inconnu | `CATALOG_NOT_FOUND` | — |

Le chiffre dans `path` est la **position dans le message**, pas l'`id` du composant (l'`id` est dans le texte du message d'erreur).
Où sort l'erreur (même contenu, quatre canaux) :

1. `processMessages` **lève** `A2uiValidationError` — attention, son `code` interne est `VALIDATION_ERROR`, pas `VALIDATION_FAILED` ; `details` liste chaque champ (`/texte`, `/couleur`).
2. `processMessagesWithErrors(messages)` **rend** un tableau d'enveloppes : `{"version":"1.0","error":{"code":"VALIDATION_FAILED","surfaceId":"s","path":"/components/0","message":"…"}}`.
3. options `errorHandler`, et `outboundListener` avec `unifiedOutbound: true` : la même enveloppe.
4. `surface.onError.subscribe` : `{code, message, surfaceId, details}`.

L'état de la surface reste intact après un refus.

### 6. Deux catalogues, deux jeux de composants — test exécuté (`tests/q6-catalogues.test.tsx`) + observé

- Un moteur peut tenir plusieurs catalogues (`new MessageProcessor([a, b])`, `addCatalog`). **La même liste de composants** est rendue par deux jeux React (`src/catalogue-neutre.tsx`, `src/catalogue-neutre-b.tsx`) : observé côte à côte dans le navigateur.
- **Aucun message ne change le catalogue d'une surface existante** (`createSurface` en double → `INTEGRITY_ERROR`). Trois voies testées :
  1. `deleteSurface` puis `createSurface` avec l'autre `catalogId`, la même liste et les données (le schéma embarqué dit pourtant qu'un `surfaceId` est unique pour la vie du moteur : prendre un nouvel identifiant — lu) ;
  2. renvoyer les composants avec `"@catalogId"` : la surface et ses données restent, les composants changent de jeu, un par un si l'on veut ;
  3. deux moteurs qui donnent **le même identifiant** à deux jeux (`catalogueB.copyWith({catalogId})`) : les messages sont identiques.

### 7. `@copilotkit/a2ui-renderer` 1.92.1 — test exécuté (`tests/q7-copilotkit.test.tsx`, `src/copilotkit/`)

Le même exemple y tourne (création, données, action, mise à jour ciblée qui garde la saisie voisine). Comparaison :
| | `@a2ui/react` 0.17.1 | `@copilotkit/a2ui-renderer` 1.92.1 |
| --- | --- | --- |
| Cœur A2UI | `web_core` 0.18.0 | copie de `web_core` **0.15.0**, version figée |
| Protocole | 1.0 dans les exemples | `createCatalog` vise **0.9 par défaut** ; 1.0 sur option |
| `allowedParents` / `allowedChildren` | appliqués | **perdus** par `createCatalog` et `createReactComponent` : la règle ne s'applique pas |
| `instructions` du catalogue | oui | non |
| Accès au moteur | direct (`MessageProcessor`) | par un hook seulement ; pas de réglage de validation |
| Composant inconnu | refusé (mode strict) | accepté, affiché « Unknown component: … » en rouge |
| Erreur | enveloppe `error` du protocole | une chaîne (`useA2UIError`) + `console.warn` + un bandeau dans la surface |
| Action | `{version, action:{…}}` | `{userAction:{…}}` |
| DOM | un élément hôte autour de chaque composant | pas d'élément hôte |
| Dépendances | zod 3, lit (via `web_core`) | + `@copilotkit/shared` (7,2 Mo installés : graphql, rxjs, `@segment/analytics-node`) |
| Page empaquetée (`vite build`) | 626 ko (176 ko gzip) | 691 ko (200 ko gzip), pour une page plus petite |

Mesures de poids : `sorties/07-build-et-poids.txt`. Seul avantage constaté de CopilotKit : un DOM sans élément hôte. Il ne compense pas la perte des règles de composition et des erreurs au format du protocole, dont le plan a besoin.

### 8. Dépendances paires — comportement observé (`sorties/12-dependances.txt`)

| Paquet | `peerDependencies` |
| --- | --- |
| `@a2ui/react` 0.17.1 | `react` et `react-dom` : `^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0` ; `zod` : `^3.25.76` |
| `@a2ui/web_core` 0.18.0 | aucune (dépend de `lit ^3.3.3`, `zod ^3.25.76`, `@preact/signals-core`) |
| `@copilotkit/a2ui-renderer` 1.92.1 | `react` et `react-dom` : `^18 \|\| ^19 \|\| ^19.0.0-rc` (marquées facultatives) |

Seul React 19.3.1 a été exécuté. `npm install zod` sans version installe zod 4, hors plage : il faut `zod@3.25.76`.

## Surprises pour `docs/etude.md` et `docs/plan.md`
1. **Pas de suppression de composant.** Aucun message ne retire un composant : on l'ôte de la liste de son parent, il sort de l'écran mais **reste dans le modèle**. `STRICT_VALIDATION` refuse alors le message (orphelin). L'outil `retirer_composant` doit donc régler `allowOrphanComponents: true` ou recréer la surface ; `coeur` doit tenir sa propre liste propre. (test)
2. **La validation stricte est sur option.** Sans `validationConfig`, un composant inconnu ou une référence absente sont **acceptés** (le rendu n'affiche rien et signale `UNKNOWN_COMPONENT_TYPE` sur `surface.onError`). Les schémas des composants connus et `allowedParents`/`allowedChildren`, eux, s'appliquent toujours. (test)
3. **Valider sans React, avec le même moteur.** `Catalog.fromJson(document)` donne un catalogue de contrats seuls ; un `MessageProcessor` construit dessus valide les mêmes messages (test). `coeur` et `mcp` peuvent réutiliser cette validation au lieu d'en écrire une. Et `catalogue.toJson()` produit le `catalogue.json` à partir des schémas Zod : une seule source est possible (proposition, à décider).
4. **Un élément hôte par composant.** Chaque composant React est rendu dans `<a2ui-react-nom style="display: contents">` (test + observé). Un sélecteur CSS « enfant direct » (`>`) entre le HTML d'un parent et celui d'un enfant ne passe plus. Le nom de l'hôte change avec le catalogue (`a2ui-react-page-2` pour le second jeu, observé). **Effet sur les styles du DSFR : non vérifié**, à essayer par le chantier DSFR.
5. **L'`id` A2UI n'est pas dans le DOM**, et un parent ne reçoit que des jetons opaques. Pour la sélection (étape 7), on peut décorer n'importe quelle implémentation sans toucher au catalogue : `view: ({node}) => <span data-a2ui-id={node.componentId}>…` (test).
6. **Changer le catalogue d'une surface** : pas de message pour cela ; voir question 6. La voie `@catalogId` garde la surface et ses données.
7. **Le catalogue de base n'est plus en React** : ses 18 composants sont des Web Components (Lit) dans `@a2ui/web_core/catalogs/basic/v1` (lu). Lit est chargé dans la page de l'essai, qui n'utilise pourtant pas ce catalogue (avertissement « Lit is in dev mode » observé en console) ; l'import qui le tire n'a pas été isolé.
8. **zod 3 obligatoire** ; `npm audit` signale une faille « high » sur zod 3.25.76 (épuisement mémoire sur de grandes collections), donc sur tous ces paquets (`sorties/13-npm-audit.txt`). À peser : le serveur validera du JSON écrit par un modèle.
9. **Outillage** : `jsdom` ≥ 30 exige Node ≥ 22.22.2 ; avec Node 22.16 il faut `jsdom` 29.1.1.

## Ce qui n'a PAS été vérifié
- Des composants DSFR (`react-dsfr`) dans ce moteur, et l'effet des éléments hôtes sur leurs styles et scripts.
- `@a2ui/agent`, A2UI Express, A2UI sur MCP, et la version du protocole qu'ils écrivent.
- React 17 et 18 (seul 19.3.1 a tourné) ; la version 0.8 ; `@catalogId` et `createSurface` complet en v0.9 (lu seulement).
- `sendDataModel`, `callRendererFunction` / fonctions d'agent, thèmes, Markdown, attributs d'accessibilité, `metadata`/extensions des composants ; grandes surfaces (performance) ; messages reçus par morceaux.
- La page empaquetée (`vite build`) dans un navigateur : seul le serveur de développement a été regardé. CopilotKit n'a pas été regardé dans un navigateur (tests jsdom et empaquetage seulement).
- La documentation en ligne et le statut « 1.0 candidate » rapporté par l'étude ; l'acceptation d'un message `"1.0"` sur une surface v0.9 (constatée par test, à ne pas exploiter).
- Les fichiers `sorties/04-…` et `05-…` viennent de sondes exploratoires supprimées ; leurs constats sont repris par les tests q4 et q5.
