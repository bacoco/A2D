# Étape 0 — chantier « Albert » : rapport

**L'essai réel sur Albert n'a pas tourné : pas d'accès.**

Fait le 13 décembre 2026, sans clé. Aucun modèle d'Albert n'a reçu de requête. Tout ce qui suit vient de trois sources, toujours nommées :

- **lu** : documentation publique d'Albert API, lue le 13 décembre 2026 (adresses en bas, notées D1 à D11) ;
- **comportement observé** : six requêtes `GET` sans authentification sur `https://albert.api.etalab.gouv.fr`, sorties dans `sorties/sans-cle/` ;
- **simulé** : la sonde lancée contre un faux serveur local. Cela prouve que la sonde marche, **rien sur Albert**.
- **inconnu** : ni lu, ni observé.

## 1. Modèles

**Lu** (D1). Le nom est celui de la documentation ; l'`id` exact rendu par `/v1/models` reste à relever. D11 demande d'utiliser l'`id` et non un alias (« les alias […] changent sans préavis »).

| Modèle (nom documenté) | Type documenté | Contexte (jetons) | Alias | Accès |
| --- | --- | --- | --- | --- |
| `gpt-oss-120b` | `text-generation` | 131 072 | `openweight-large` | ouvert |
| `gemma-4-31b-it` | `text-generation` | 131 072 | `openweight-medium` | ouvert |
| `ministral-3-8b-instruct-2512` | `text-generation` | 262 144 | `openweight-small` | ouvert |
| `deepseek-v4-flash` | `text-generation` | 131 072 | `openweight-code` (provisoire) | en cours de restriction aux administrations partenaires |
| `mistral-medium-3-5` | `image-text-to-text` | 262 144 | `mistral-medium-latest` | administrations partenaires seulement |
| `lightonocr-3-4b` | « OCR (multimodal) » | non indiqué | `openweight-ocr` | ouvert |
| `mistral-ocr-4-1-1` | `image-to-text` | 16 384 | `mistral-ocr-latest` | administrations partenaires seulement |
| `bge-m3` | `text-embeddings-inference` | 8 192 | `openweight-embeddings` | ouvert |
| `bge-reranker-v2-m3` | `text-classification` | 8 192 | `openweight-rerank` | ouvert |
| `whisper-large-v3` | `automatic-speech-recognition` | audio ≤ 20 Mo | `openweight-audio` | ouvert |

**Comportement observé.** `GET /v1/models` sans clé : HTTP 401, `{"detail":"Not authenticated"}` (`sorties/sans-cle/corps_v1_models.txt`). La description OpenAPI publique (`corps_openapi.json.txt`, version `0.9.6`) donne la forme d'un modèle : `id`, `type`, `aliases`, `max_context_length`, `costs`. Elle ne contient **aucun champ de capacité** (outils, vision, schéma) : la liste des modèles ne dira donc pas ce que chaque modèle sait faire.

**Écart relevé.** Les types de l'OpenAPI observée sont `text-generation`, `text-embeddings-inference`, `text-classification`, `automatic-speech-recognition`, `image-to-text`. Le type `image-text-to-text` n'y est pas ; D8 l'annonce déprécié depuis la version 0.9.0 (19 octobre 2026) au profit de `text-generation`, mais D1 et D4 le citent encore.

**À vérifier avec une clé** : la liste réelle, les `id` exacts, les types réels, les modèles réellement ouverts au compte.

## 2. Appels d'outils (`tools` / `tool_choice`)

**Lu.** D3 : `tools` au format OpenAI ; `tool_choice` vaut `none`, `auto`, `required` ou un outil imposé ; enchaînement avec un message de rôle `tool`. D1 porte une note « Comportement du function calling » pour quatre modèles :

| Modèle | Ce que dit D1 |
| --- | --- |
| `gpt-oss-120b`, `gemma-4-31b-it`, `ministral-3-8b-instruct-2512` | Hors flux, l'appel d'outil arrive avec un `content` vide. |
| `deepseek-v4-flash` | `tool_choice` doit être mis **explicitement** à `auto`, sinon aucun `tool_calls`. L'appel arrive avec un `content` non vide. |
| Les quatre, en flux (`stream`) | Arguments morcelés sur plusieurs morceaux ; `finish_reason: "tool_calls"` arrive dans un morceau à part, sans `tool_calls`. |
| `mistral-medium-3-5` | Rien : **inconnu**. |

**Comportement observé.** Le schéma de requête de l'OpenAPI ne déclare que `messages`, `model`, `stream` et accepte les champs en plus ; `tools` n'y figure pas. D8 explique : les champs non déclarés sont « relayés au provider ». Le schéma de réponse contient bien des appels d'outils (`ChatCompletionMessageFunctionToolCall`).

**À vérifier avec une clé** : tout. Aucun appel d'outil n'a été fait. La documentation ne dit pas si les arguments rendus respectent le schéma, ni si plusieurs appels dans une réponse fonctionnent.

## 3. Sortie contrainte par schéma (`response_format`)

**Lu** (D4). `{"type": "json_object"}` : JSON valide, à condition de demander aussi du JSON dans la consigne. `{"type": "json_schema", "json_schema": {...}}` : « sorties structurées guidées par un schéma JSON ». C'est dit pour l'API en général ; **par modèle : inconnu.** D4 ajoute lui-même un avertissement « À vérifier » sur les champs exacts.

**Comportement observé.** `response_format` n'est pas déclaré dans l'OpenAPI (même raison qu'au point 2).

**À vérifier avec une clé** : acceptation par modèle, et surtout si le schéma est réellement imposé (la sonde contrôle le JSON rendu).

## 4. Images en entrée

**Lu.** D4 : `content` en liste, avec `{"type": "image_url", "image_url": {"url": "data:image/png;base64,..."}}`, sur `/v1/chat/completions`. D1, par modèle :

| Modèle | Ce que dit D1 |
| --- | --- |
| `ministral-3-8b-instruct-2512` | « Format d'entrées : `text`, `image` » ; « multimodal ». Ouvert. |
| `mistral-medium-3-5` | « Format d'entrées : `text`, `image` » ; « analyse d'images ». Partenaires seulement. |
| `gemma-4-31b-it` | Décrit pour « l'analyse d'images », sans ligne « Format d'entrées ». |
| `lightonocr-3-4b` | OCR par `/v1/chat/completions` (lecture de texte dans une image, pas conversation). |
| `gpt-oss-120b`, `deepseek-v4-flash` | Aucune mention d'image. |

D4 conseille pour les images un modèle de type `image-text-to-text`, type que D8 dit déprécié : la documentation se contredit, d'où l'intérêt de l'essai.

**Comportement observé** : rien (il faut une clé).

**À vérifier avec une clé** : quels modèles acceptent l'image et la *voient* (la sonde envoie un carré rouge et attend « rouge »). Réponse provisoire à la question 7 de l'étude (« quel modèle de vision ? ») : candidats lus, `ministral-3-8b-instruct-2512` et `gemma-4-31b-it` ; non essayés.

## 5. Limites de débit et autres contraintes

**Lu** (D1, D5). Limites par compte et par modèle, en requêtes par minute et par jour (RPM, RPD) et en jetons par minute et par jour (TPM, TPD), selon un niveau d'accès. Niveau **Expérimentation** (celui d'un agent de l'État sans démarche) :

| Modèle | RPM | RPD | TPM | TPD |
| --- | --- | --- | --- | --- |
| `gpt-oss-120b` | 10 | 1 000 | 128 000 | 1 280 000 |
| `gemma-4-31b-it` | 25 | 500 | 128 000 | 2 460 000 |
| `ministral-3-8b-instruct-2512` | 50 | 1 000 | 128 000 | 2 460 000 |
| `deepseek-v4-flash` | 50 | illimité | 246 000 | illimité |

- Niveaux au-dessus (D5) : « Production limitée » (formulaire + courriel), « Production », « Partenaire ». Exemple : `gpt-oss-120b` passe à 50 RPM en production limitée.
- Les jetons comptés sont ceux de la demande **et** de la réponse, raisonnement et appels d'outils compris. Dépassement : HTTP 429. Modèle saturé : HTTP 503 « Model is too busy » (D7).
- Chaque réponse d'un modèle porte `x-ratelimit-limit-requests`, `-remaining-requests`, `-reset-requests` et les mêmes en `-tokens` (D5). `GET /v1/limits` rend les limites du compte et ce qu'il en reste.
- Contexte : voir le tableau du point 1. **Longueur maximale de sortie : inconnue** (non documentée). D1 prévient que pour `gpt-oss-120b` le raisonnement consomme `max_tokens` (prévoir plus de 1 024).
- Clé valable un an au plus (D10). Pas de garantie de disponibilité en Expérimentation (D5).

**Comportement observé.** L'OpenAPI décrit `/v1/limits` (types `tpm`, `tpd`, `rpm`, `rpd`, valeur `null` = illimité) et les réponses 429 et 503 de `/v1/chat/completions`. Les réponses sans clé portent `x-request-id` (sauf `/openapi.json`) ; aucun en-tête `x-ratelimit-*` (normal : ils ne sont annoncés que sur les appels à un modèle).

**À vérifier avec une clé** : le niveau réel du compte, les valeurs de `/v1/limits`, les en-têtes réels, les latences.

## 6. Adresse, chemins, authentification, SDK

| Point | Réponse | Preuve |
| --- | --- | --- |
| Adresse de base | `https://albert.api.etalab.gouv.fr` ; pour le SDK, `baseURL` = `https://albert.api.etalab.gouv.fr/v1` | lu (D6, D9) ; observé : champ `servers` de l'OpenAPI |
| Chemins | `/v1/models`, `/v1/models/{model}`, `/v1/chat/completions`, `/v1/limits`, `/v1/embeddings`, `/v1/ocr`, `/v1/rerank`, `/v1/audio/transcriptions`, `/health`, `/health/models` | observé : OpenAPI |
| Sans clé | `/health` → 200 `{"status":"ok"}` ; `/v1/models` → 401 avec `www-authenticate: Bearer` ; `/openapi.json` → 200 ; `/docs` → 200 (Swagger « OpenGateLLM ») ; `/` et `/documentation` → 404 | observé : `sorties/sans-cle/resume.txt` |
| Authentification | `Authorization: Bearer <clé>` ; la clé commence par `sk-` | lu (D6, D10) ; observé : schéma `HTTPBearer` de l'OpenAPI |
| SDK `openai` officiel | Exemples JavaScript et Python donnés avec le SDK | lu (D4, D6). **Non essayé sur Albert.** |
| Version | Albert API `0.9.6`, logiciel OpenGateLLM | observé : OpenAPI, page `/docs` |

Commande des observations (une par chemin, aucun en-tête ajouté) : `curl -sS -m 20 -D entetes_X.txt -o corps_X.txt https://albert.api.etalab.gouv.fr<chemin>`.

## Ce que cela change pour le plan

- **Le chatbot ne peut pas appeler Albert depuis le navigateur** : D7 dit que l'API ne renvoie volontairement pas d'en-tête CORS. Il faut une partie serveur qui garde la clé. (Lu, non observé.)
- Toujours envoyer `tool_choice: "auto"` avec `tools` ; en flux, recoller les arguments et ne pas attendre `tool_calls` dans le dernier morceau. (Lu.)
- En Expérimentation, 10 requêtes par minute sur `gpt-oss-120b` et 500 par jour sur `gemma-4-31b-it` : une boucle d'agent à plusieurs appels par message et les mesures de l'étape 5 s'y heurteront. (Lu.)
- Le catalogue bouge : quatre modèles retirés le 1er décembre 2026 (D1). Garder le modèle réglable, comme prévu.
- La documentation porte ses propres avertissements « À vérifier » (D2, D4) : elle ne remplace pas l'essai.

## Obtenir un accès (ce que dit la documentation)

1. **Qui** (D6, D7) : les agents de la fonction publique d'État et des organismes sous tutelle de l'État. Collectivités et associations : non, sauf co-tutelle de l'État.
2. **Comment** (D6) : se connecter à `https://albert.playground.etalab.gouv.fr` avec ProConnect et son adresse professionnelle, puis créer une clé sur la page « API Keys ». Elle n'est affichée qu'une fois.
3. **Accès refusé** (D7) : demande par le DataPass `https://datapass.api.gouv.fr/formulaires/produits_dinum/demande/nouveau`.
4. **Entreprise** (D9) : écrire à `albert.api@numerique.gouv.fr` pour une clé d'intégration temporaire. Conditions lues : une administration cliente identifiée (« les intégrations ne sont pas ouvertes à titre exploratoire »), un compte ProConnect, le domaine de l'entreprise autorisé par l'équipe.

**Ce que le propriétaire doit fournir** : une clé Albert (`sk-…`) dans la variable d'environnement `ALBERT_API_KEY`, et dire de quel cas il relève. Si aucun cas ne s'applique, il n'y a pas d'accès : c'est le premier risque du projet, avant toute question technique.

## L'essai simulé (ce n'est pas Albert)

`npm test` (sortie : `sorties/npm-test-simule.txt`, 3 tests réussis) lance la sonde contre `faux-albert.mjs`, faux serveur local à réponses figées. Il établit, pour la sonde seulement :

- sans clé : arrêt, message clair, code de sortie 2, aucune requête ;
- avec une fausse clé : les sept essais par modèle se déroulent, le tableau distingue « oui », « refusé (HTTP …) » et « HTTP 200, critère non rempli » ;
- la fausse clé a bien été envoyée au serveur et n'apparaît ni à l'écran ni dans les fichiers de `sorties/simule/` ; une fuite ajoutée exprès fait échouer le test (essayé une fois, puis retiré) ;
- rien n'est écrit dans `sorties/reel/`.

## Reste à faire avec une clé

Une commande, depuis ce dossier, clé dans l'environnement (détails dans `LISEZMOI.md`) :

```sh
npm ci --ignore-scripts && node sonder-albert.mjs
```

Elle répondra par l'exécution aux points 1 à 6 (environ sept requêtes par modèle de conversation) et écrira `sorties/reel/<date>/tableau.md`. Non couvert par la sonde, à faire à l'étape 1 : le flux (`stream`), plusieurs appels d'outils dans une réponse, la longueur maximale de sortie, la tenue sous charge, et la question de fond — un modèle d'Albert écrit-il de l'A2UI valide.

## Sources lues le 13 décembre 2026

Toutes sous `https://guides.ia.numerique.gouv.fr/albert-api/` : D1 `modeles/available-models` · D2 `modeles/model-types` · D3 `guides/function-calling` · D4 `guides/chat-completions` · D5 `compte-and-usage/quotas` · D6 `prise-en-main/readme` et `prise-en-main/quickstart` · D7 `ressources/faq` · D8 `ressources/changelog` · D9 `guides/entreprises-se-connecter-a-albert-api` · D10 `compte-and-usage/api-keys` · D11 `guides/code`.
Aussi lus : `https://ia.numerique.gouv.fr/outils-ia/albert-api/` et le README de `https://github.com/etalab-ia/OpenGateLLM` (ni l'un ni l'autre ne parle d'outils, de schéma ou d'images). Non lus : le code d'OpenGateLLM, `https://docs.opengatellm.org`, la page « Tarifs et limites » du site.
