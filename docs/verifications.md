# Vérifications de l'étape 0

Faites le 13 décembre 2026. Ce document rassemble ce que les essais ont établi avant d'écrire le produit. Le détail, les commandes pour tout rejouer et les sorties brutes sont dans le rapport de chaque chantier :

| Chantier | Rapport | Ce qui a tourné |
| --- | --- | --- |
| Rendu | [`essais/etape-0/rendu/RAPPORT.md`](../essais/etape-0/rendu/RAPPORT.md) | 47 tests ; affichage vu dans un navigateur |
| Agent et MCP | [`essais/etape-0/agent-mcp/RAPPORT.md`](../essais/etape-0/agent-mcp/RAPPORT.md) | 13 tests ; serveur MCP d'essai |
| DSFR | [`essais/etape-0/dsfr/RAPPORT.md`](../essais/etape-0/dsfr/RAPPORT.md) | contrôle de types, construction, planche vue dans un navigateur |
| Jonction | [`essais/etape-0/jonction/RAPPORT.md`](../essais/etape-0/jonction/RAPPORT.md) | voir la section 4 |
| Albert | [`essais/etape-0/albert/RAPPORT.md`](../essais/etape-0/albert/RAPPORT.md) | **aucun essai réel** ; 3 tests contre un faux serveur |

## Niveaux de preuve

- **lu** : documentation, types ou code lus.
- **test** : test automatisé passé.
- **observé** : vu dans un navigateur ou dans la sortie d'une commande.
- **simulé** : essai contre un faux serveur. Ce n'est jamais un résultat d'Albert.
- **inconnu** : ni lu ni observé.

Aucun modèle d'IA n'a été appelé pendant l'étape 0.

## 1. Rendu

| Fait | Preuve |
| --- | --- |
| Le moteur retenu est `@a2ui/react` 0.17.1 avec `@a2ui/web_core` 0.18.0. `@copilotkit/a2ui-renderer` 1.92.1 est écarté : il perd les règles « parents et enfants permis » et embarque une copie ancienne du cœur (0.15.0). | test |
| Le protocole retenu est A2UI **1.0**. Le champ `version` vaut exactement `"1.0"`. Les codes `UNALLOWED_PARENT` et `UNALLOWED_CHILD` ne sortent qu'en 1.0. | test |
| En 1.0, `createSurface` peut porter `components` et `dataModel` : un écran entier en un message. | test |
| Un composant du catalogue se déclare par un contrat (nom, schéma Zod, parents et enfants permis) et un rendu React (`createComponentImplementation`). `catalogue.toJson()` écrit le catalogue en JSON. | test |
| Un composant reçoit ses propriétés déjà résolues : une liaison `{"@path": …}` arrive comme sa valeur, avec une fonction pour l'écrire ; une action arrive comme une fonction. Ses enfants arrivent comme des jetons opaques à passer à `buildChild`. | test |
| **Retouche ciblée** : renvoyer un seul composant par son `id` ne touche que lui. Le champ voisin garde le même nœud du DOM, sa saisie et le focus. | test, observé |
| Une mise à jour est un **remplacement complet** du composant ; un message `updateComponents` est atomique. | test |
| Un clic sort en `{"version":"1.0","action":{name, surfaceId, sourceComponentId, timestamp, context}}`. | test, observé |
| Le paquet ne fournit **aucun transport** : on appelle `processMessages` soi-même. Boucle complète vue dans un navigateur avec un flux SSE. | test, observé |
| Sans option, le moteur accepte un composant inconnu ou une référence absente. La validation stricte est une option (`STRICT_VALIDATION`). | test |
| Chaque composant est rendu dans un élément hôte `<a2ui-react-…>` en `display: contents`. | test, observé |
| L'`id` A2UI n'est pas dans le DOM ; on peut l'y poser en décorant le rendu, sans toucher au catalogue. | test |
| Dépendances paires : React 17, 18 ou 19 ; zod `^3.25.76` (zod 4 est hors plage). Seul React 19.3.1 a tourné. | observé |

## 2. Agent et MCP

| Fait | Preuve |
| --- | --- |
| `@a2ui/agent` 0.4.0 ne dépend d'aucun fournisseur de modèle. Il produit les consignes pour le modèle et analyse sa réponse (`parseResponse`). | observé |
| A2UI Express est dans ce paquet et c'est son format par défaut. Consignes pour le catalogue de base : 20 489 caractères en Express, 44 175 en JSON direct. | observé |
| **On valide sans modèle, dans Node** : `validatePayload` et `RendererState.commit` (`@a2ui/agent`) sont stricts ; `mapErrorToRendererMessage` (`@a2ui/web_core`) donne le code du protocole. | observé, test |
| `RendererState` tient l'état d'une surface sans DOM, en tout ou rien : après un refus, l'état est inchangé. | observé, test |
| Le chemin d'une erreur est un **rang dans le message** (`/components/0/variant`), pas un `id`. Les erreurs d'intégrité n'ont pas de chemin. Un seul composant fautif est rapporté par appel. | observé |
| **Le protocole n'a aucun message pour retirer un composant**, ni pour une mise à jour partielle. Sorti de la liste de son parent, un composant reste dans l'état. | observé, test |
| Pas d'historique ni d'annulation publics. | lu |
| Le format de catalogue 1.0 a bien `instructions`, `allowedParents`, `allowedChildren`. `metadata` n'admet que `extensions`. `@checks` n'est pas un champ de catalogue mais une clé posée sur un composant. | observé |
| En 1.0, un `id` n'admet pas de tiret : `fil_ariane` passe, `fil-ariane` non. | observé |
| `Catalog.fromJson` ne contrôle pas le catalogue : avec un `$ref` cassé, la propriété n'est plus contrôlée du tout. | observé |
| SDK MCP `@modelcontextprotocol/sdk` 1.32.2 : outils avec schéma, ressources, transports en mémoire, stdio et HTTP. Les abonnements demandent quelques lignes de bas niveau. | test |
| Le SDK 1.32.2 efface `capabilities.a2ui` ; seul `capabilities.extensions["org.a2ui/ui"]` arrive au serveur. | test |
| Un même processus sert MCP et diffuse les messages A2UI en SSE ; un écouteur reçoit exactement les messages du résultat d'outil, rien après un refus, et l'état courant s'il arrive en retard. L'écouteur était un script Node, pas un navigateur. | test |
| Une ligne v2 du SDK MCP est publiée (`@modelcontextprotocol/server` 2.5.0, 8 décembre 2026). Elle n'a pas été essayée. | observé (registre npm) |
| `npm audit` signale une faille classée « haute », sans correctif, dans zod < 4.6.6 (mémoire épuisée sur de très grandes collections). | observé |

## 3. DSFR

| Fait | Preuve |
| --- | --- |
| `@codegouvfr/react-dsfr` 1.36.2 embarque le DSFR **1.14.2**, pas le 1.15.4. `@gouvfr/dsfr` n'est ni exigé ni installé. | lu, observé |
| Le DSFR 1.14.2 embarqué est sous licence MIT « à l'exception de la fonte Marianne ». « Etalab 2.0 » ne vaut que pour le 1.15.4. | lu |
| Lot 1 : 14 lignes sur 18 ont un composant `react-dsfr`. Page, Titre, Texte et Lien se font avec des classes. Grille, colonne et conteneur aussi. Le DSFR n'a pas de classe « pile ». | test, observé |
| Plusieurs composants ne prennent pas d'enfants mais des tableaux de propriétés (`buttons`, `tabs`, `options`, `segments`, `data`) et des fonctions (`onClick`, `onChange`, `getPageLinkProps`). Case à cocher et Bouton radio sont des groupes ; « Onglet » demande un conteneur. | test |
| Sous Vite, le chargement tient en une balise `<link>` vers `main.css` et un appel `startReactDsfr`. Rien à copier dans le dépôt ; les polices restent dans `node_modules`. | observé |
| La planche des 18 composants s'affiche avec les styles, les polices et les icônes, sans erreur de page. | observé |
| Rendu dynamique : un onglet ajouté après coup, des onglets et un accordéon montés, démontés puis remontés fonctionnent. Un tag supprimable n'est pas retiré tout seul. | observé |
| `optimize-css` devine les composants en lisant le code source : il ne convient pas quand l'agent choisit à l'exécution. Feuille complète : 784 ko (101 ko compressée) avec `assetsInlineLimit: 0`. | test |
| `@gouvfr/dsfr` 1.15.4 a un script `preinstall` qui demande d'accepter les modalités d'utilisation ; `--ignore-scripts` le saute. Non concerné tant que ce paquet n'est pas installé. | lu |

## 4. Jonction : `react-dsfr` dans `@a2ui/react`

**Observé** à 1440 × 900. L’hôte entre rangée et colonne supprime les 12 px de gouttière. Grille pose elle-même les colonnes. GroupeBoutons et Onglets construisent les tableaux de propriétés à partir des nœuds enfants résolus. Sur 50 éléments comparés au rendu direct, aucun écart mesuré après adaptation. Libre ajouté en cours de route garde un accordéon fonctionnel après nettoyage HTML par DOMPurify. Isolation CSS non établie.

**Test**. 34 tests passés. Contrats Zod sérialisés par toJson et relus dans Node, même décision sur l’écran et les sept erreurs comparées au moteur strict. Pour imposer Page à la racine, ajouter un contrôle explicite. Voir le [rapport](../essais/etape-0/jonction/RAPPORT.md).

## 5. Albert

**L'essai réel n'a pas tourné : pas d'accès.**

| Fait | Preuve |
| --- | --- |
| Modèles de conversation ouverts sans démarche : `gpt-oss-120b`, `gemma-4-31b-it`, `ministral-3-8b-instruct-2512`. | lu |
| Appels d'outils au format OpenAI documentés pour ces trois modèles et pour `deepseek-v4-flash` ; `tool_choice: "auto"` à envoyer explicitement. | lu |
| Sortie contrainte (`json_object`, `json_schema`) documentée pour l'API en général ; par modèle : inconnu. | lu |
| Images en entrée annoncées pour `ministral-3-8b-instruct-2512`, évoquées pour `gemma-4-31b-it`. | lu |
| Débit du niveau de base : 10 requêtes par minute sur `gpt-oss-120b`, 25 sur `gemma-4-31b-it`, 50 sur `ministral-3-8b-instruct-2512`. | lu |
| `/health` répond 200, `/v1/models` répond 401 sans clé ; la description OpenAPI est publique (version 0.9.6) et ne dit pas ce que chaque modèle sait faire. | observé |
| **L'API ne renvoie aucun en-tête CORS** et le pré-vol `OPTIONS` répond 405 : un navigateur ne peut pas l'appeler directement. | observé |
| La sonde `sonder-albert.mjs` va au bout contre un faux serveur et ne laisse la clé nulle part. | simulé |

Reste à faire avec une clé : tout ce qui concerne le comportement réel des modèles.

## 6. Documentation relue à la source

Relevé dans [`essais/etape-0/lectures-a-la-source.txt`](../essais/etape-0/lectures-a-la-source.txt) (niveau « lu », a2ui.org, 13 décembre 2026).

- La spécification A2UI 1.0 porte le statut « Current ». La page qui, d'après l'étude, classait la 1.0 « candidate » n'existe plus : elle redirige vers une page où ce mot n'apparaît pas.
- Extension MCP d'A2UI : type `application/a2ui+json`, adresses `a2ui://`, identifiant `org.a2ui/ui`. Un résultat d'outil porte un texte de repli et une ressource embarquée. Quatre outils sont réservés au retour du rendu vers le serveur (`a2ui_action`, `a2ui_error`, `a2ui_call_function`, `a2ui_function_response`), cachés au modèle. `structuredContent` y a un sens réservé.

Lu aussi, sur GitHub : `alexandra-guiderdoni/dsfr-agentic-kit` (Licence Ouverte 2.0). Il produit des pages HTML statiques à partir d'une description JSON ; il ne fait pas de retouche composant par composant. Son inventaire (48 composants, 136 variantes), ses fiches par composant et ses 54 règles d'audit du DOM rendu peuvent servir au catalogue et à la contre-expertise du rendu. Il vise le DSFR 1.15 : ce qui s'applique au 1.14.2 embarqué n'a pas été vérifié. Rien n'a été exécuté.

## 7. Ce que cela change par rapport à l'étude et au premier plan

1. Le cœur dépend de `@a2ui/agent` **et** de `@a2ui/web_core` : la validation stricte vient du premier.
2. Retirer, déplacer, modifier une seule propriété, annuler, relire l'arbre : à écrire dans le cœur.
3. Les erreurs rendues à l'agent doivent être complétées par l'`id` du composant fautif.
4. Le catalogue lui-même doit être contrôlé au chargement.
5. Le chatbot a besoin d'une partie serveur : Albert refuse les appels d'un navigateur, et la clé doit rester côté serveur.
6. Le catalogue DSFR décrit le DSFR 1.14.2. Il lui faut un adaptateur entre ses contrats et les propriétés de `react-dsfr`, et ses propres composants pour Page, Titre, Texte, Lien et la mise en page.
7. La feuille de style complète du DSFR est chargée, sans `optimize-css`.
8. Les entrées des outils sont bornées en taille, à cause de la faille signalée dans zod 3.
9. Le SDK MCP reste en 1.32.2, seule ligne essayée.

## 8. Ce qui n'a pas été vérifié

- Tout comportement réel d'Albert : appels d'outils, sortie contrainte, images, latence, et surtout s'il écrit de l'A2UI valide.
- React 17 et 18 ; un autre navigateur que Chromium ; thème sombre, clavier, accessibilité.
- Les lots 2 à 4 du catalogue ; la Modale.
- Un vrai hôte MCP du commerce ; les sessions HTTP et l'authentification du serveur MCP ; le SDK MCP v2.
- Un `EventSource` de navigateur sur le flux SSE du serveur MCP d'essai.
- Le comportement sur de grandes surfaces.

## 9. Versions figées par les essais

Node 22.16 · `@a2ui/react` 0.17.1 · `@a2ui/web_core` 0.18.0 · `@a2ui/agent` 0.4.0 · `@modelcontextprotocol/sdk` 1.32.2 · `@codegouvfr/react-dsfr` 1.36.2 (DSFR 1.14.2) · React 19.3.1 · zod 3.25.76 · Vite 8.4.2 · TypeScript 7.0.2 · vitest 5.1.2 · jsdom 29.1.1 (les versions suivantes demandent un Node plus récent).

## 10. Complément du 13 décembre après l’étape 0

**Observé sur Albert** avec la sonde de la section 5. Dix modèles listés. Les appels simples d’outil et leur retour ont satisfait le critère de la sonde sur deepseek-v4-flash-0731, gemma-4-31b-it, gpt-oss-120b, ministral-3-8b-instruct-2512 et mistral-medium-3-5. Les trois modèles Gemma, Ministral et Mistral Medium ont répondu « rouge » au test de l’image. Ce test ne mesure pas leur capacité à comprendre une maquette. Les réponses et limites du compte restent dans les sorties locales ignorées.

**Chatbot réel**. [Parcours exécuté](../essais/produit/albert.txt) avec gpt-oss-120b, retenu comme valeur initiale pour le texte. Création et retouche ciblée observées dans Chromium. Sur la même demande de création, [Gemma](../essais/produit/albert-gemma.txt) a fourni une chaîne au lieu du nombre attendu, y compris après correction demandée. Deux essais antérieurs avec des consignes différentes sont conservés. Une affirmation de réussite du modèle ne garantit aucune mutation. L’interface indique séparément la version appliquée. Il ne s’agit pas de la campagne comparative de l’essai 0a.

**Simulé**. [Faux serveur](../essais/produit/simulation.txt) sur un port séparé, sans clé. Vérification du transport de la planche, d’un refus corrigé, d’une création avec Libre, d’une retouche et du mode texte JSON. Ce dernier s’active en passant mode « texte » au serveur. Les mises à jour de données y remplacent la racine.
