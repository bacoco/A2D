# A2DSFR

Catalogue DSFR et composants React pour [A2UI](https://github.com/google/A2UI) : un agent pilote en direct une interface faite de vrais composants du Système de Design de l'État.

**État : démarrage (13 décembre 2026). Rien n'est encore écrit ni essayé.** Ce dépôt contient pour l'instant le cadre du projet et le plan du premier essai.

**Projet non officiel.** Il n'émane ni du Service d'information du Gouvernement ni de l'équipe du DSFR, et n'a pas été validé par eux.

## L'idée

A2UI est un protocole ouvert : un agent décrit une interface en JSON, à partir d'un **catalogue** de composants permis, et l'application l'affiche avec ses propres composants. A2UI prévoit qu'on apporte le catalogue de son système de design. Il n'en existe pas pour le DSFR : c'est ce que ce dépôt fournit.

On ne récrit rien de ce qu'A2UI fournit déjà : protocole, validation, moteur de rendu, SDK d'agent.

## Ce que le dépôt contiendra

1. **Le catalogue DSFR** (`catalogues/dsfr/catalogue.json`), au format A2UI : pour chaque composant, ses propriétés, ses règles de composition, sa description pour le modèle, et la correspondance avec le DSFR (classe, composant `@codegouvfr/react-dsfr`, fiche, version).
2. **Les composants React** qui réalisent ce catalogue avec `@codegouvfr/react-dsfr`, enregistrés auprès du moteur React d'A2UI.
3. **Un serveur MCP** qui encapsule le tout : il tient l'état des surfaces, connaît le catalogue et valide chaque changement. Ses outils : lister et décrire les composants, créer une surface (toute la liste de composants en un appel), modifier des composants par leur identifiant, valider, capturer. N'importe quel agent compatible MCP peut ainsi créer et retoucher une interface ; une erreur de validation lui revient comme résultat d'outil, et il se corrige. Le serveur n'affiche rien : il pousse les changements au moteur de rendu.
4. **Un chatbot de démonstration**, branché sur [Albert](https://albert.api.etalab.gouv.fr), l'API d'IA de l'État : on décrit l'interface ou la maquette voulue, elle s'affiche en composants DSFR, et chaque message suivant la modifie composant par composant. Albert est le modèle par défaut ; l'adresse et le modèle se règlent (API compatible OpenAI), et la clé reste dans une variable d'environnement, jamais dans le dépôt.
5. **Générés à partir du catalogue** : la planche des composants (chaque composant, ses variantes, son nom exact) et des écrans types (messages A2UI + capture).

**Le design est interchangeable.** Le DSFR est le premier module ; chaque design vit dans `catalogues/<design>/` avec son catalogue et ses composants. Le serveur MCP, le chatbot et le moteur de rendu ne connaissent que le catalogue qu'on leur donne.

**Images de design pour le modèle** : la planche et les écrans types peuvent être joints aux consignes d'un modèle de vision. Leur utilité n'est pas acquise ; l'essai la mesure (avec et sans).

## Ce qu'il ne contient pas

Pas de protocole, de moteur de rendu, de SDK ni de validation maison. Rien qui dépende d'une application particulière. Aucune clé d'accès.

## À qui il sert

- À Intention (dépôt privé), premier utilisateur : les écrans et maquettes d'un projet deviennent des surfaces A2UI pilotées par le chat.
- À tout assistant d'un service de l'État qui doit afficher, dans une conversation, une interface conforme au DSFR.

## Périmètre d'usage du DSFR

Le DSFR est réservé aux sites en `.gouv.fr` et aux applications mobiles de l'État ; chaque site doit être approuvé par le SIG, et un usage hors cadre qui crée une confusion avec un service public expose à des sanctions pénales (modalités d'utilisation du 20 juillet 2026, [systeme-de-design.gouv.fr](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants)). Ce dépôt est destiné aux projets des services de l'État : s'en servir ne donne aucun droit d'employer le DSFR hors de ce cadre. Le bloc-marque « République française » n'est à employer que si le service y a droit.

## Briques reprises

Versions publiées sur npm le 13 décembre 2026 ; rien n'est encore installé ici.

| Paquet | Version | Licence | Rôle |
| --- | --- | --- | --- |
| `@a2ui/web_core` | 0.18.0 | Apache-2.0 | État des surfaces, liaisons de données, validation |
| `@a2ui/react` | 0.17.1 | Apache-2.0 | Moteur de rendu React |
| `@a2ui/agent` | 0.4.0 | Apache-2.0 | SDK d'agent : enseigne le catalogue au modèle, compile sa réponse en messages |
| `@copilotkit/a2ui-renderer` | 1.92.1 | MIT | Autre moteur React, avec `createCatalog` (solution de repli) |
| `@codegouvfr/react-dsfr` | 1.36.2 | MIT | Composants React du DSFR |
| `@gouvfr/dsfr` | 1.15.4 | Etalab 2.0, polices Marianne exclues | Le DSFR lui-même |

Point à trancher pendant l'essai : la version du protocole (la spécification affiche la v1.0 comme courante ; le guide des moteurs de rendu classe la v0.9.1 « en production » et la v1.0 « candidate »).

## Licence

[Licence Ouverte 2.0 (Etalab 2.0)](LICENSE.md), la même que le code du DSFR : réutilisation libre, y compris commerciale, à condition de citer la source.

Elle ne porte que sur ce dépôt. Elle ne donne aucun droit sur le DSFR, dont l'usage reste réservé aux services de l'État (voir plus haut), ni sur les polices Marianne et la marque de l'État.

## Feuille de route

| Étape | Contenu | Sortie |
| --- | --- | --- |
| **0a** | Un modèle d'Albert écrit-il de l'A2UI valide, en texte et par appels d'outils ? Voir [`docs/essai-0a.md`](docs/essai-0a.md) | Un taux de réponses valides. Si c'est un échec, on s'arrête là. |
| **0b** | Lot 1 : 18 composants (catalogue + React), serveur MCP, planche, deux écrans types, chatbot de démonstration sur Albert | Une interface générée et retouchée en parlant |
| **0c** | Mesures comparées au kit actuel d'Intention | Rapport et décision |
| 1 | Lots 2 à 4 du catalogue, règles de composition | Catalogue versionné |
| 2 | Autres designs | `catalogues/<design>/` |

Le détail des lots est dans [`catalogues/dsfr/README.md`](catalogues/dsfr/README.md).

## Documents

- [`docs/etude.md`](docs/etude.md) : les décisions, ce qu'A2UI fournit, toutes les idées d'interaction, les risques, les sources.
- [`docs/plan.md`](docs/plan.md) : le plan global d'implémentation (architecture, serveur MCP, chatbot, étapes).
- [`docs/essai-0a.md`](docs/essai-0a.md) : le premier essai sur Albert.
- [`docs/reprise.md`](docs/reprise.md) : l'état du projet et la consigne pour reprendre le travail.
- [`AGENTS.md`](AGENTS.md) : les consignes pour les agents.
