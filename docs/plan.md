# Plan global d'implémentation

Rédigé le 13 décembre 2026. **Plan non encore vérifié par l'exécution** : les API des paquets A2UI, de `react-dsfr`, du SDK MCP et d'Albert n'ont pas été essayées. L'étape 0 sert à le faire ; elle peut modifier la suite. Le contexte et les décisions sont dans [`etude.md`](etude.md).

## But

Une personne décrit une interface à un chatbot ; elle s'affiche en vrais composants du design choisi (DSFR d'abord) ; chaque message, clic ou geste suivant la modifie composant par composant.

## Architecture

```mermaid
flowchart LR
  P[Personne] --> C[Chatbot]
  C -->|demande + outils| M[Modèle : Albert]
  M -->|appels d'outils| S[Serveur MCP A2DSFR]
  S -->|messages A2UI validés| R[Moteur de rendu A2UI]
  R -->|action : composant cliqué| C
  D[(Module de design : catalogue + composants)] --> S
  D --> R
  S -.->|planche, écrans types| M
```

- **Le serveur MCP est le cœur** : il tient l'état des surfaces, charge un module de design, valide chaque changement et diffuse des messages A2UI. Il ne dépend d'aucun modèle ni d'aucune interface.
- **Le module de design** est la seule pièce qui connaît le DSFR.
- **Le chatbot** est un client MCP comme un autre, avec une interface.

## Organisation du dépôt (proposition)

```
packages/
  coeur/        état des surfaces, validation contre un catalogue, opérations, versions — aucun design, aucun modèle
  mcp/          serveur MCP : outils et ressources, au-dessus de coeur
  rendu/        hôte React du moteur A2UI ; reçoit un module de design
  chatbot/      application de démonstration (interface + boucle d'agent sur Albert)
catalogues/
  dsfr/         catalogue.json, composants React (react-dsfr), styles, instructions, équivalences, planche, exemples
  neutre/       second module, minimal, qui prouve que le design est interchangeable
docs/
essais/         scripts et résultats des essais (sorties brutes comprises)
```

## Le module de design (contrat)

Un dossier `catalogues/<design>/` qui fournit :

1. `catalogue.json` au format A2UI : composants, propriétés, parents et enfants permis, `instructions`, et en `metadata` la correspondance avec le design réel.
2. Les **composants React**, un par entrée du catalogue.
3. Les styles et ressources à charger.
4. `equivalences.json` : pour chaque composant, son rôle commun (action, saisie, liste, navigation…), qui sert à passer d'un design à l'autre.
5. La **planche** et les **écrans types**, générés.

Règle : `coeur`, `mcp`, `rendu` et `chatbot` ne contiennent aucun nom de composant ni aucune classe d'un design. Un test le vérifie en faisant tourner les mêmes scénarios avec `dsfr` et `neutre`.

## Les outils du serveur MCP (première liste)

| Outil | Rôle |
| --- | --- |
| `lister_designs` | Les modules de design disponibles. |
| `lister_composants` | Les composants du design choisi : nom, usage, propriétés. |
| `decrire_composant` | Le schéma complet d'un composant, ses parents et enfants permis, un exemple. |
| `creer_surface` | Crée un écran à partir de **toute** la liste de composants, en un appel. |
| `modifier_composants` | Remplace un ou plusieurs composants par leur `id`. |
| `deplacer_composant` | Change le parent ou la position d'un composant. |
| `retirer_composant` | Retire un composant et son sous-arbre. |
| `modifier_donnees` | Met à jour le modèle de données. |
| `lire_surface` | L'état courant : arbre, ou un sous-arbre. |
| `valider` | Contrôle une description sans l'appliquer. |
| `capturer` | Image de la surface, avec ou sans repères numérotés. |
| `annuler` / `versions` | Historique des opérations. |
| `changer_design` | Applique un autre module ; rend la liste des remplacements. |

Ressources MCP : le catalogue, la planche, les écrans types, l'état de chaque surface. Toute erreur de validation revient comme résultat d'outil, avec le code et le chemin du champ fautif. S'appuyer sur le guide « A2UI sur MCP » plutôt que d'inventer la forme des échanges.

## Le chatbot

- Une zone de conversation et la surface à côté.
- Boucle d'agent : le modèle reçoit la demande, les outils MCP et, si utile, la planche ; il appelle les outils ; la surface se met à jour.
- **Albert par défaut**, par son API compatible OpenAI ; adresse et modèle réglables ; clé dans une variable d'environnement, jamais dans le dépôt ni dans les journaux.
- Repli si un modèle n'accepte pas les appels d'outils : il écrit du JSON ou de l'A2UI Express, compilé par `@a2ui/agent`, puis appliqué par les mêmes fonctions de `coeur`.
- Ensuite, les gestes de [`etude.md`](etude.md), section 4 : sélection, barre d'actions, panneau de propriétés, glisser, texte sur place, repères numérotés, trois modes.

## Les images de design

La planche et les écrans types sont générés à partir du module de design, donc toujours à jour. Leur envoi au modèle est une **option**, mesurée à l'étape 5 (avec et sans). Si elles n'apportent rien, elles restent une documentation et ne sont plus envoyées.

## Étapes

Chaque étape se termine par une démonstration exécutée et un court compte rendu dans `essais/` ou `docs/`. Les étapes 0 et 1 conditionnent tout le reste.

### Étape 0 — Vérifications (quatre chantiers indépendants, à mener en parallèle)

| Chantier | Questions à trancher, par l'exécution |
| --- | --- |
| **Rendu** | Comment déclarer un catalogue sur mesure et ses composants dans `@a2ui/react` ? Quelle version du protocole choisir ? Comment injecter des messages et recevoir les actions ? Le moteur de CopilotKit est-il un meilleur appui ? Un exemple minimal qui tourne. |
| **Agent et MCP** | Que fournit `@a2ui/agent` (consignes, compilation, validation, Express) ? Que fournit le SDK MCP TypeScript ? Que prescrit le guide « A2UI sur MCP » ? Peut-on valider une description sans modèle ? Un serveur MCP minimal qui crée et modifie une surface. |
| **DSFR** | Pour les 18 composants du lot 1 : composant `react-dsfr`, propriétés, variantes ; comment charger styles, scripts et polices dans une application Vite ; conditions des polices Marianne. Un tableau de correspondance. |
| **Albert** | Liste des modèles ; lesquels acceptent les appels d'outils, la sortie contrainte par schéma, les images ; limites de débit. Demande un accès à Albert. |

Sortie : `docs/verifications.md` (faits établis, avec le niveau de preuve) et ce plan corrigé.

### Étape 1 — Essai Albert ([`essai-0a.md`](essai-0a.md))

Un modèle d'Albert écrit-il de l'A2UI valide, en texte et par appels d'outils, avec le catalogue de base ? **Si non, s'arrêter et le dire.**

### Étape 2 — Cœur

État des surfaces, validation contre un catalogue, opérations (créer, modifier, déplacer, retirer, données), versions et annulation, vérification du périmètre d'un changement. Testé avec le catalogue de base d'A2UI, sans aucun design.

### Étape 3 — Module DSFR, lot 1

Les 18 composants (liste dans [`catalogues/dsfr/README.md`](../catalogues/dsfr/README.md)) : catalogue, composants React, composant `Libre`, planche, deux écrans types. Affichage d'une surface écrite à la main.

### Étape 4 — Serveur MCP

Les outils et ressources ci-dessus ; canal vers le moteur de rendu ; essai depuis un client MCP du commerce.

### Étape 5 — Chatbot et mesures

Chatbot sur Albert. Mesures : réponses valides du premier coup et après une correction ; retouches où seul le composant visé change ; respect des demandes explicites ; variété de trois propositions ; passages par `Libre` ; latence ; avec et sans images de design. Sorties brutes conservées.

### Étape 6 — Second module de design

`catalogues/neutre/`, une dizaine de composants. Les mêmes scénarios passent avec les deux modules ; `changer_design` fonctionne.

### Étape 7 — Gestes directs

Sélection, barre d'actions tirée du catalogue, panneau de propriétés, glisser, texte sur place, repères numérotés, trois modes, compte rendu avec annulation.

### Étape 8 — Catalogue DSFR complet

Lots 2 à 4, règles de composition, coquille (en-tête, pied de page, navigation).

### Étape 9 — Diffusion

Paquets publiés, documentation d'intégration, branchement dans Intention (côté Intention : issues 449 à 451 de son dépôt).

## Critères d'acceptation transverses

- Une retouche qui vise un composant ne modifie que lui (et son parent s'il change de place).
- Un composant garde son `id` d'une version à l'autre.
- Une demande hors catalogue aboutit à l'écran, par le composant `Libre`.
- Aucun nom de design hors de `catalogues/`.
- Aucune clé dans le dépôt ; un essai contre un modèle simulé n'est jamais présenté comme un résultat d'Albert.
- Ordinateur, grand écran (1440 px) ; pas de travail pour le téléphone à ce stade.

## Ce qui attend une décision du propriétaire

Voir [`etude.md`](etude.md), section 7, et [`reprise.md`](reprise.md).
