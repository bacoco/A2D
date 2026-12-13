# Sonde d'une API compatible OpenAI — 2026-12-13T07:54:45.001Z

**ESSAI CONTRE UN MODÈLE SIMULÉ (faux serveur local http://127.0.0.1:5184). CE N'EST PAS UN RÉSULTAT D'ALBERT.**

- Adresse : `http://127.0.0.1:5184` — chemins `/v1/models`, `/v1/limits`, `/v1/chat/completions`, en-tête `Authorization: Bearer` (clé jamais écrite).
- Liste des modèles par le SDK `openai` 7.74.0 : oui (4 modèles).
- `GET /v1/limits` : HTTP 200 (brut dans `limites.json`).
- Niveau de preuve : simulé. Sorties brutes : `sorties-brutes.json`, `modeles.json`.

| modèle | type | contexte | limites | simple | outil | retour_outil | json_schema | json_object | image | outil_par_sdk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `simule-complet` | text-generation | 8192 | rpm 60 · tpm illimité | oui · 0.0 s | oui · 0.0 s | oui · 0.0 s | oui · 0.0 s | oui · 0.0 s | oui · 0.0 s | oui · 0.0 s |
| `simule-texte-seul` | text-generation | 4096 | rpm 60 · tpm illimité | oui · 0.0 s | HTTP 200, critère non rempli · 0.0 s | non essayé | refusé (HTTP 400) · 0.0 s | HTTP 200, critère non rempli · 0.0 s | refusé (HTTP 422) · 0.0 s | HTTP 200, critère non rempli · 0.0 s |
| `simule-limite` | text-generation | 4096 | rpm 60 · tpm illimité | refusé (HTTP 429) · 0.0 s | refusé (HTTP 429) · 0.0 s | non essayé | refusé (HTTP 429) · 0.0 s | refusé (HTTP 429) · 0.0 s | refusé (HTTP 429) · 0.0 s | refusé (HTTP 429) · 0.0 s |
| `simule-embeddings` | text-embeddings-inference | 512 | rpm 60 · tpm illimité | — | — | — | — | — | — | — |

Lecture des colonnes (une requête par case, sans nouvel essai) :

- `simple` : une réponse texte non vide.
- `outil` : `tools` + `tool_choice: "auto"` ; « oui » si le modèle appelle `creer_surface` avec des arguments JSON conformes au schéma.
- `retour_outil` : le résultat de l'outil est renvoyé (rôle `tool`) ; « oui » si le modèle conclut par un texte. « non essayé » s'il n'y a pas eu d'appel d'outil.
- `json_schema`, `json_object` : `response_format` ; « oui » si le contenu est un JSON conforme au schéma.
- `image` : un PNG rouge de 64 px en `image_url` ; « oui » si la réponse dit « rouge » (le modèle a vu l'image).
- `outil_par_sdk` : le même appel d'outil, envoyé par le SDK `openai` officiel.
- « HTTP 200, critère non rempli » : la requête est acceptée mais la réponse ne fait pas ce qui est demandé.
- « — » : modèle hors conversation (embeddings, audio, OCR…), listé sans essai.
