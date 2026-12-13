# A2DSFR

**Montrez ce qui doit changer. Dites comment. Voyez la page évoluer.**

Créez une page DSFR avec Claude Code, puis affinez-la à la souris ou à la voix. La maquette et sa télécommande flottante s’ouvrent dans deux fenêtres indépendantes. Déplacez-les et redimensionnez-les comme vous voulez.

![Deux annotations sur la page Compléter ma demande, avec le titre et le bloc d’aide repérés dans l’ordre.](docs/captures/annotation.png)

## Piloter la maquette depuis Claude Code

Copiez cette phrase dans Claude Code sur votre ordinateur, depuis le dossier où vous voulez travailler.

> Récupère https://github.com/bacoco/A2DSFR dans ce dossier si nécessaire, suis docs/lancement.md pour installer localement tout ce qui manque, ouvre la maquette et la télécommande en deux fenêtres sans barre d’adresse, vérifie leur connexion et garde la main via MCP pour mes prochaines demandes.

L’atelier tourne sur votre ordinateur. Claude Code prépare le navigateur de l’atelier et peut modifier la page directement. La voix et la discussion intégrée nécessitent un accès serveur à Albert. [Préparer son poste et connecter un agent](docs/lancement.md).

## Une seule prise pour plusieurs retouches

Par défaut, maintenez le micro, parlez et relâchez. La commande part aussitôt. Essayez « Ajoute un accordéon Informations pratiques en bas de page avec le texte Ouvert le lundi ».

Pour garder la souris libre, choisissez **Continu**. Survolez le titre en disant « Renomme ce titre Mes demandes ». Passez au bouton et ajoutez « Et ici, écris Confirmer ». Arrêtez la prise. La maquette se met à jour dès que la demande est comprise. Si un détail manque, la télécommande [vous pose une question](docs/captures/question.png). Reprenez le micro pour répondre. La télécommande garde la question, vos gestes et votre sélection. Pour changer de sujet, cliquez sur **Nouvelle demande**.

Essayez « Ajoute un bouton jour et nuit en haut à droite ». Passez en mode **Utiliser** puis cliquez sur la lune pour passer du [jour](docs/captures/jour.png) à la [nuit](docs/captures/nuit.png). Cliquez sur le soleil pour revenir au jour. Vous pouvez annuler une seule retouche dans la maquette.

| Pour montrer plusieurs objets | Pour une demande rapide | Pour préciser par écrit |
| --- | --- | --- |
| ![Prise continue en pause](docs/captures/pause.png) | ![Micro maintenu pendant la dictée](docs/captures/micro.png) | ![Discussion dépliée avec le titre sélectionné](docs/captures/discussion.png) |
| **Continu** libère la souris. Mettez en pause pour interrompre la prise et le suivi des gestes. | **Maintenir** enregistre tant que vous appuyez. Relâchez pour appliquer la demande. | **Discussion** reprend la dictée ou les annotations. Repliez-la sans perdre votre brouillon. |

Avec **Aperçu en direct**, Albert reçoit des extraits de quatre secondes pendant la prise. Les mots apparaissent avec un décalage. Seule la demande complète envoyée à la fin peut modifier la maquette. Sans cette option, le son part à la fin de la prise.

Un clic précise la cible si le pointeur traverse plusieurs objets. Pendant la dictée, les objets restent en place. Claude peut préparer le micro, mais vous seul démarrez la prise.

## Choisir son micro et sa disposition

Sélectionnez votre micro en haut de la télécommande. Cliquez sur **Préparer** pour le garder ouvert entre deux demandes. Le voyant système reste allumé. En mode **Maintenir**, appuyez pendant toute la phrase puis relâchez pour envoyer. **Couper** libère le micro. Pendant la prise, le centre du micro pulse même dans le silence. Votre voix fait courir une vague autour du cercle. En pause, le mouvement s’arrête.

| Micro central | Console | Bandeau |
| --- | --- | --- |
| ![Micro au centre de la télécommande](docs/captures/pret.png) | ![État de la prise à gauche du micro](docs/captures/console.png) | ![Modes, état et micro côte à côte](docs/captures/ligne.png) |

## Annoter, déplacer, modifier

Le panneau **Propriétés** est replié au départ. Son icône en haut à droite permet de consulter les réglages et la structure. Vous pouvez annoter panneau fermé.

**Option + clic** sur Mac ou **Alt + clic** sélectionne directement un objet à annoter. Cliquez ensuite sur le suivant. Chaque remarque garde son numéro et sa cible. Demandez à Claude de lire les annotations ou insérez-les dans la discussion.

**Montrer** ouvre les propriétés de la sélection. Double-cliquez sur un texte simple pour le corriger sur place. Activez **Déplacer** pour réorganiser la page, puis **Utiliser** pour essayer la maquette.

![Page de dépôt d’un justificatif avec le titre sélectionné et ses propriétés à droite.](docs/captures/edition.png)

## Un atelier commun à vos agents

Le serveur MCP partage la page, ses versions et ses annotations. Claude Code, le chat et un autre agent connecté peuvent travailler sur la même maquette. Les changements sont contrôlés par le catalogue A2UI avant affichage.

[Guide technique](docs/technique.md) · [Essais et limites](docs/reprise.md) · [Plan du projet](docs/plan.md) · [Étude](docs/etude.md)

Projet non officiel destiné aux services de l’État. L’usage du [DSFR](https://www.systeme-de-design.gouv.fr/) et du bloc-marque est réservé aux services habilités. La [Licence Ouverte 2.0](LICENSE.md) du projet ne confère aucun droit sur ces éléments.
