# Essai 0a — un modèle d'Albert écrit-il de l'A2UI valide ?

**État : à faire.** Ce document décrit l'essai ; aucun résultat n'existe encore.

## Question

Avec le SDK d'agent d'A2UI et le **catalogue de base** (sans DSFR), les modèles d'Albert produisent-ils des messages A2UI valides ? Tout le projet en dépend : si la réponse est non et qu'aucun réglage ne la change, il faut revoir l'approche avant d'écrire un seul composant.

## Ce qu'il faut

- Un accès à l'API d'Albert, compatible OpenAI (`/v1/chat/completions`). La clé est lue dans une variable d'environnement ; elle n'entre ni dans le dépôt ni dans les journaux.
- `@a2ui/agent` et le catalogue de base d'A2UI.
- La liste des modèles d'Albert à essayer, dont un modèle de vision.

## Déroulé

1. Faire produire par le SDK les consignes du catalogue de base.
2. Envoyer à chaque modèle une dizaine de demandes d'écran simples et variées : une liste avec filtres, un formulaire, une fiche, un écran d'accueil. Pas de scénario de quantités ni de calculs.
3. Compiler et valider chaque réponse avec le SDK.
4. Sur chaque réponse invalide, renvoyer **une fois** l'erreur exacte au modèle et valider de nouveau.
5. Faire l'essai dans trois modes : JSON direct, A2UI Express, puis **appels d'outils** (le modèle appelle « créer une surface » et « modifier des composants », comme il le fera avec le serveur MCP). Vérifier d'abord, modèle par modèle, qu'Albert accepte les appels d'outils.
6. Sur trois écrans valides, demander une retouche d'un seul composant et vérifier que seul ce composant est renvoyé.

## Mesures

Par modèle et par mode :

- part de réponses valides du premier coup, puis après une correction ;
- types d'erreurs (composant inconnu, propriété inconnue, parent non permis, JSON mal formé) ;
- taille de sortie ; latence médiane et au 95e centile ;
- retouches où seul le composant visé est renvoyé.

Conserver les sorties brutes des modèles et les cas d'échec.

## Lecture du résultat

- **Poursuivre** si au moins un modèle d'Albert atteint, après une correction, un taux de réponses valides suffisant pour un usage en chat. Le seuil est à fixer avant de lire les résultats ; proposition : 9 réponses sur 10.
- **Sinon** : essayer la sortie contrainte par schéma si Albert la propose, puis un format d'écriture plus court ; à défaut, s'arrêter et le dire.

Un essai contre un répondant simulé ne compte pas : il faut de vraies réponses d'Albert.
