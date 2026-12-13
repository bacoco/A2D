# Chantier « Albert » de l'étape 0

**L'essai réel sur Albert n'a pas tourné : pas d'accès.** Ce dossier contient ce qui a été établi sans clé ([`RAPPORT.md`](RAPPORT.md)) et la sonde prête à tourner.

## Lancer l'essai réel (quand la clé sera là)

La clé se met dans l'environnement, jamais dans un fichier. Par exemple, sans la laisser dans l'historique du terminal :

```sh
read -rs ALBERT_API_KEY && export ALBERT_API_KEY   # coller la clé, puis Entrée
```

Puis, depuis ce dossier, une commande :

```sh
npm ci --ignore-scripts && node sonder-albert.mjs
```

- `ALBERT_API_KEY` : obligatoire. Sans elle, arrêt immédiat (code 2), aucune requête.
- `ALBERT_BASE_URL` : facultative ; par défaut `https://albert.api.etalab.gouv.fr` (adresse documentée). Une adresse distante sans `https` est refusée.

## Ce que fait la sonde

1. `GET /v1/models` et `GET /v1/limits`.
2. Pour chaque modèle de conversation (type `text-generation` ou `image-text-to-text`), sept requêtes en série : réponse simple, appel d'outil (`creer_surface`), retour du résultat de l'outil, `response_format` `json_schema`, `response_format` `json_object`, image en entrée (PNG rouge fabriqué en mémoire), puis le même appel d'outil par le SDK `openai` officiel.
3. Relève pour chaque requête : code HTTP, latence, en-têtes `x-ratelimit-*`, `retry-after`, `x-request-id`, réponse brute.

Compter environ 7 requêtes par modèle de conversation, `max_tokens` 2048. Pas de nouvel essai après un refus.

## Ce qui est produit

Dans `sorties/reel/<date>/` (un dossier par lancement) :

| Fichier | Contenu |
| --- | --- |
| `tableau.md` | Un tableau : une ligne par modèle, une colonne par essai, avec la lecture des colonnes. |
| `sorties-brutes.json` | Chaque requête et sa réponse brute. |
| `modeles.json`, `limites.json` | Réponses brutes de `/v1/models` et `/v1/limits`. |

La clé n'apparaît ni à l'écran ni dans ces fichiers : aucun en-tête de requête n'est enregistré, et tout ce qui est écrit passe par un masquage de la clé.

## Essai simulé (ce n'est pas Albert)

```sh
npm test
```

Lance `faux-albert.mjs` (faux serveur local, port 5184, réponses figées), fait tourner la sonde contre lui avec une fausse clé repérable, puis cherche cette clé dans tout ce qui a été produit. Les sorties vont dans `sorties/simule/`, jamais dans `sorties/reel/`. Le serveur s'arrête avec le test. **Un résultat de `sorties/simule/` ne dit rien d'Albert.**

## Fichiers

- `sonder-albert.mjs` : la sonde.
- `faux-albert.mjs`, `essai-simule.test.mjs` : le faux serveur et son test.
- `sorties/sans-cle/` : ce qu'Albert répond sans authentification (13 décembre 2026), dont sa description OpenAPI publique.
- `sorties/npm-test-simule.txt` : la sortie du dernier `npm test`.
