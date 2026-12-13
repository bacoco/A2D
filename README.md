# A2DSFR

Catalogue DSFR et composants React pour [A2UI](https://github.com/google/A2UI) : un agent pilote en direct une interface faite de vrais composants du Système de Design de l'État.

**État : démarrage (13 décembre 2026). Rien n'est encore écrit ni essayé.** Ce dépôt contient pour l'instant le cadre du projet et le plan du premier essai.

## L'idée

A2UI est un protocole ouvert : un agent décrit une interface en JSON, à partir d'un **catalogue** de composants permis, et l'application l'affiche avec ses propres composants. A2UI prévoit qu'on apporte le catalogue de son système de design. Il n'en existe pas pour le DSFR : c'est ce que ce dépôt fournit.

On ne récrit rien de ce qu'A2UI fournit déjà : protocole, validation, moteur de rendu, SDK d'agent.

## Ce que le dépôt contiendra

1. **Le catalogue DSFR** (`catalogues/dsfr/catalogue.json`), au format A2UI : pour chaque composant, ses propriétés, ses règles de composition, sa description pour le modèle, et la correspondance avec le DSFR (classe, composant `@codegouvfr/react-dsfr`, fiche, version).
2. **Les composants React** qui réalisent ce catalogue avec `@codegouvfr/react-dsfr`, enregistrés auprès du moteur React d'A2UI.
3. **Générés à partir des deux premiers** : la planche des composants (chaque composant, ses variantes, son nom exact), des écrans types (messages A2UI + capture), une page de démonstration.

D'autres designs pourront suivre, chacun dans `catalogues/<design>/`.

## Ce qu'il ne contient pas

Pas de protocole, de moteur de rendu, de SDK ni de validation maison. Rien qui dépende d'une application particulière.

## À qui il sert

- À [Intention](https://github.com/bacoco/Intention) (dépôt privé), premier utilisateur : les écrans d'un projet deviennent des surfaces A2UI pilotées par le chat. Étude et plan : issue 449 d'Intention.
- À tout assistant d'un service de l'État qui doit afficher, dans une conversation, une interface conforme au DSFR.

## Périmètre d'usage du DSFR

Le DSFR est réservé aux sites en `.gouv.fr` et aux applications mobiles de l'État ; chaque site doit être approuvé par le SIG, et un usage hors cadre qui crée une confusion avec un service public expose à des sanctions pénales (modalités d'utilisation du 20 juillet 2026, [systeme-de-design.gouv.fr](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants)). Ce dépôt est destiné aux projets des services de l'État. Il est **privé** tant que l'essai n'est pas concluant et que l'équipe du DSFR n'a pas été consultée.

## Briques reprises

Versions publiées sur npm le 13 décembre 2026 ; rien n'est encore installé ici.

| Paquet | Version | Licence | Rôle |
| --- | --- | --- | --- |
| `@a2ui/web_core` | 0.18.0 | Apache-2.0 | État des surfaces, liaisons de données, validation |
| `@a2ui/react` | 0.17.1 | Apache-2.0 | Moteur de rendu React |
| `@a2ui/agent` | 0.4.0 | Apache-2.0 | SDK d'agent : enseigne le catalogue au modèle, compile sa réponse en messages |
| `@copilotkit/a2ui-renderer` | 1.92.1 | MIT | Autre moteur React, avec `createCatalog` (solution de repli) |
| `@codegouvfr/react-dsfr` | 1.36.2 | MIT | Composants React du DSFR |
| `@gouvfr/dsfr` | 1.15.4 | etalab-2.0 (selon npm) | Le DSFR lui-même |

Points à trancher pendant l'essai : la version du protocole (la spécification affiche la v1.0 comme courante ; le guide des moteurs de rendu classe la v0.9.1 « en production » et la v1.0 « candidate »), et la licence de ce dépôt.

## Feuille de route

| Étape | Contenu | Sortie |
| --- | --- | --- |
| **0a** | Un modèle d'Albert écrit-il de l'A2UI valide avec le SDK et le catalogue de base ? Voir [`docs/essai-0a.md`](docs/essai-0a.md) | Un taux de réponses valides. Si c'est un échec, on s'arrête là. |
| **0b** | Lot 1 : 18 composants (catalogue + React), planche, deux écrans types | Démonstration pilotée par un chat minimal |
| **0c** | Mesures comparées au kit actuel d'Intention | Rapport et décision |
| 1 | Lots 2 à 4 du catalogue, règles de composition | Catalogue versionné |
| 2 | Autres designs | `catalogues/<design>/` |
| 3 | Ouverture éventuelle du dépôt | À décider |

Le détail des lots est dans [`catalogues/dsfr/README.md`](catalogues/dsfr/README.md).
