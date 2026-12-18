# Images, rôles de modèles et réglages

Ce document décrit comment Shape est découpé, ce qui existe pour ajouter des images, et le plan pour configurer les modèles depuis la télécommande. Chaque section indique son état : **en place** (code et essais dans le dépôt) ou **proposé** (rien n'est encore codé).

## Les trois parties de Shape · en place

| Partie | Dossier | Rôle | Modèle ou clé |
|---|---|---|---|
| MCP | `packages/mcp`, `packages/coeur` | Lit, valide, enregistre et applique les changements de pages. Sert l'aperçu et les images en HTTP. | Aucun. Le MCP n'appelle jamais de modèle. |
| Module LLM | `packages/llm` | Comprend les demandes du chat et de la voix, transcrit l'audio, prépare les plans. C'est un client du MCP comme un autre. | Oui : Albert par défaut. |
| Interface | `packages/editeur`, `packages/chatbot` | La télécommande et l'aperçu, dans le navigateur. | Aucun. Elle passe par le serveur. |

Les dépendances vont dans un seul sens : le module LLM importe le MCP, jamais l'inverse. Avec `--mcp` (`npm run mcp`), le module LLM ne démarre pas. Le serveur HTTP démarre dans les deux modes : il sert l'aperçu, `/mcp` et `/images/`.

Un agent externe, comme Claude Code ou Codex, utilise directement le MCP, avec son propre modèle. La télécommande utilise le module LLM, qui utilise le MCP.

## Ajouter une image sans reconstruire · en place

Avant cet outil, une image devait être copiée dans `catalogues/dsfr/public/assets/`, puis il fallait reconstruire l'application avec `npm run build`. L'outil MCP `ajouter_image` supprime ces deux étapes.

```json
{"name":"ajouter_image","arguments":{"chemin":"/chemin/absolu/vers/image.png"}}
```

Réponse :

```json
{"source":"/images/bf7a0a55938b9055.png","type":"image/png","octets":631689}
```

On donne ensuite `source` comme source d'image à un composant. Dans le modèle DSFR, c'est la propriété `source` de `ContenuMedias`.

Fonctionnement (`packages/mcp/images.mjs`) :

- **Formats acceptés :** PNG, JPEG ou WebP, 5 Mo au plus. Le format est contrôlé par la signature des octets, et non par l'extension du nom (`lireImage`, dans `packages/chatbot/piece.mjs`). Un fichier qui n'est pas une image est refusé.
- **Nom du fichier :** les 16 premiers caractères de l'empreinte SHA-256 du contenu. Une même image n'est stockée qu'une fois, et son adresse ne change jamais. Le serveur peut donc la déclarer immuable dans le cache du navigateur.
- **Stockage :** `.atelier/<port>/images/`, à côté de `atelier.json`. Le dossier `.atelier/` est ignoré par git. Sans dossier de projet, les images vont dans un dossier temporaire et ne vivent que le temps de la session.
- **Service :** `GET /images/<empreinte>.<png|jpg|webp>`. Toute autre adresse sous `/images/` renvoie 404.
- **Chemin plutôt que base64 :** `borner` plafonne chaque appel d'outil à 256 Kio, et le serveur HTTP refuse au-delà (413). Un fichier local n'a pas cette limite. Les deux clients actuels, un agent externe ou le module LLM, tournent sur la machine du serveur.
- **Archivage :** archiver un projet ou en ouvrir un nouveau ne supprime aucune image.

Essai : `essais/produit/images.test.mjs` ajoute une image, vérifie qu'un doublon garde la même adresse, que les fichiers qui ne sont pas des images et les chemins relatifs sont refusés, puis lit l'image par HTTP.

## Rôles de modèles · proposé

La télécommande a besoin de trois services. Chacun est un **rôle**, que l'on associe à une connexion et à un modèle :

| Rôle | Usage | Aujourd'hui |
|---|---|---|
| Comprendre | Chat, voix, plans et vision des captures | `packages/llm/modele.mjs`, réglé par `A2UI_BASE_URL`, `A2UI_MODEL` et `A2UI_API_KEY`, sinon Albert |
| Écouter | Transcription de la voix | `packages/llm/transcrire.mjs`, réglé par `A2UI_TRANSCRIPTION_BASE_URL`, `A2UI_TRANSCRIPTION_MODEL`, `A2UI_TRANSCRIPTION_FORMAT` et `A2UI_TRANSCRIPTION_API_KEY`, sinon Albert et `whisper-large-v3` |
| Dessiner | Génération et retouche d'images | Absent. On passe aujourd'hui par un agent externe. |

Une **connexion** est une adresse compatible OpenAI et son authentification : Albert, OpenAI, Mistral, OpenRouter, un LiteLLM, ou Ollama en local. Plusieurs connexions peuvent coexister, chaque rôle choisissant la sienne. La liste des modèles vient de `GET /v1/models`. Cette liste ne dit pas à quoi sert chaque modèle : c'est l'utilisateur qui associe un modèle à un rôle.

Les rôles, les réglages et les clés appartiennent au module LLM. Le MCP reste sans modèle et sans clé.

### Dessiner

- **Par défaut :** l'interface d'images compatible OpenAI (`/v1/images/generations`, `/v1/images/edits`). Le module LLM enregistre l'image reçue dans un fichier, puis appelle `ajouter_image`.
- **En option :** un serveur MCP d'images. Ses outils ne suivent aucun standard. C'est donc le modèle du rôle « Comprendre » qui lit leur description et les appelle. C'est plus souple, mais moins prévisible.
- Les erreurs du service sont affichées telles quelles dans la télécommande, sans nouvel essai automatique.

### Points à vérifier pour chaque fournisseur

- **Transcription :** Shape demande le format `diarized_json` d'Albert. Un autre fournisseur peut ne proposer que le format standard `verbose_json`. Le LiteLLM de BHub, avec `albert/openweight-audio`, accepte `diarized_json` (essai du 14 décembre 2026 sur une phrase synthétique).
- **Vision :** `A2UI_VISION=auto` n'active la vision que pour Gemma sur Albert. Pour un autre modèle capable de lire les images, il faut `A2UI_VISION=1`.
- **Droits de la clé :** une clé peut être limitée à certains modèles.
- **Appels d'outils :** essai du 14 décembre 2026 avec `sh essais/produit/albert.sh` sur le LiteLLM de BHub. `qwen4-local`, `qwen3.8-flash-next` et `albert/openweight-large` réussissent. `albert/openweight-medium`, alias de `gemma-4-31b-it`, envoie `niveau: "1"` au lieu de `1` et répète l'erreur, en direct sur Albert comme via LiteLLM, avec ou sans `enable_thinking`.
- **Schémas d'outils :** les serveurs fondés sur llama.cpp refusent un `$ref` qui ne mène nulle part (HTTP 500). Le module LLM recopie donc les références internes des schémas avant d'en retirer `surfaceId` (`sansReferences` dans `packages/llm/agent.mjs`).

## Écran Réglages · proposé

Le parcours d'un nouvel utilisateur :

1. Il lance `npm run atelier`. Comme aucun réglage n'existe, la télécommande ouvre l'écran Réglages.
2. Il choisit un fournisseur dans une liste ou saisit une adresse, colle sa clé, puis clique sur **Tester**. L'écran affiche les modèles disponibles.
3. Il choisit un modèle pour chacun des trois rôles. Un rôle peut rester vide : sans « Écouter », la télécommande n'a pas de micro.
4. Il enregistre.

Gardes-fous prévus :

- Les réglages sont écrits dans `.atelier/reglages.json`, lisible seulement par l'utilisateur (droits 600) et ignoré par git. Les variables d'environnement l'emportent sur ce fichier.
- Une clé enregistrée n'est jamais renvoyée au navigateur. L'écran affiche « clé enregistrée » et propose « Remplacer ».
- Le serveur n'écoute que sur `127.0.0.1`. L'ouvrir au réseau exposerait les réglages, et donc les clés.

**Décision en attente :** aujourd'hui, `AGENTS.md` demande que la clé Albert reste dans l'environnement. Saisir une clé dans l'écran obligerait à changer cette règle. L'autre choix est que l'écran demande seulement le nom d'une variable d'environnement.

## Ordre de construction

1. `ajouter_image` · **fait**.
2. Rôles « Comprendre » et « Écouter » réglables par l'environnement · **fait**. Les lire aussi dans un fichier de réglages reste à faire, avec l'environnement en priorité.
3. Rôle « Dessiner » par l'interface d'images compatible OpenAI · **fait** (outil `generer_image` du chat). Le MCP d'images, pour les retouches, reste en option.
4. Écran Réglages : choix du modèle du chat et de la voix parmi ceux de la connexion · **fait** (bouton roue dentée de la télécommande). Restent la saisie d'une connexion, le rôle « Dessiner » et le parcours de premier lancement.
