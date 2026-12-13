# Guide technique

Pour les deux fenêtres, voir le [lancement par Claude Code](lancement.md). Les commandes suivantes concernent le mode intégré et les vues séparées sur le port 5187.

## Démarrer en local

Avec Node 24 et npm, depuis la racine du dépôt, exécuter les commandes suivantes. Le serveur lit ALBERT_API_KEY dans son environnement. Sans clé, les outils et gestes restent utilisables. Ne jamais placer la clé dans le code ou dans une variable destinée au navigateur.

```sh
npm install --ignore-scripts --save-exact
npm run preparer
npm test
npm run build
npm start
```

Ouvrir [l’atelier local](http://127.0.0.1:5187/), [la planche](http://127.0.0.1:5187/?vue=planche), [le dossier](http://127.0.0.1:5187/?vue=dossier) ou [les préférences](http://127.0.0.1:5187/?vue=preferences). Les trois dernières pages sont des exemples statiques. Le [rendu direct](http://127.0.0.1:5187/?direct) suit toutes les surfaces. Un client MCP peut utiliser le transport HTTP sans session à l’adresse `http://127.0.0.1:5187/mcp`. Utiliser l’identifiant `ecran` pour ouvrir directement dans l’atelier.

- Demander « Crée un écran avec un titre et un paragraphe », puis « Remplace uniquement le titre ». Le numéro de version indique les modifications appliquées.
- En mode Montrer, sélectionner un composant, modifier ses propriétés ou double-cliquer sur du texte simple. Dans Structure, glisser avant une cible ou utiliser Alt + flèche verticale. En mode Annoter, regrouper les remarques, les relire puis les envoyer.
- Le chat et la dictée partagent le [modèle configuré](#choisir-le-modèle). Pour la simulation isolée sans clé, après construction, lancer `node essais/produit/simulation.mjs`.

## Déplacer et redimensionner

Dans la maquette, activez **Montrer** puis **Déplacer**. Glissez sur le bord gauche ou droit d’un élément pour partager sa ligne. Pour en intercaler un troisième, visez le bord commun. Pour empiler, déposez au centre de la moitié supérieure ou inférieure.

Pour déposer un bloc sous un autre dans sa colonne, visez le bas du bloc ou le vide juste en dessous. **Sous la ligne, pleine largeur** sort le bloc de sa colonne et le place après la grille. Une seule annulation restaure la position et la taille.

Après le dépôt, la sélection reste sur le bloc déplacé. Tirez la poignée bleue ou saisissez sa largeur en pourcentage du parent et sa hauteur minimale en pixels. Le contenu peut dépasser cette hauteur pour rester lisible. **Taille auto** rétablit les dimensions naturelles. Pour un conteneur difficile à viser, choisissez-le dans **Propriétés → Structure**.

Quand la poignée dépasse la colonne, le cadre indique la nouvelle part sur 12 et les voisins se réajustent au relâchement. Utilisez la poignée gauche pour élargir le dernier bloc vers la gauche. La colonne entière change de largeur, y compris les éléments empilés qu’elle contient. Une hauteur minimale déjà saisie reste active pendant un déplacement. Si un grand vide subsiste, choisissez **Taille auto**.

**Part de ligne** règle la place de la colonne sur 12 unités. **Ajuster la ligne** distribue le reste entre ses voisines. **Équilibrer** partage les 12 unités au plus près de l’égalité. Un changement d’ordre sans ajout ni retrait de colonne conserve les parts. Les boutons groupés et les onglets gardent leur structure propre.

Le MCP autonome expose ces gestes dans `composer`. Fournir la version affichée pour refuser une modification concurrente. Utiliser `placer` avec `id`, `repere` et `cote` (gauche, droite, avant, apres), `repartir` avec l’identifiant de colonne et `largeur` (0 pour équilibrer), ou `retoucher` avec `largeurPct` et `hauteurMin` (0 pour réinitialiser). Le catalogue contrôle les parents autorisés et exige au moins une unité par colonne. Un lot invalide ne publie aucune modification.

## Utiliser les fenêtres indépendantes

- Pour travailler sans chatbot, lancer `npm run mcp` à la place de `npm start`. Le serveur expose les outils et l’éditeur sans charger la conversation. Une clé est nécessaire pour les appels à Albert.
- Depuis [l’écran](http://127.0.0.1:5187/?editeur), utiliser les boutons de fenêtre pour détacher les vues. Avec la conversation activée, ouvrir [la discussion](http://127.0.0.1:5187/?chat). Chaque vue peut s’ouvrir séparément. Autoriser les fenêtres dans le navigateur.
- En mode Montrer, déplacer les éléments avant un autre élément ou utiliser la structure. En mode Annoter, choisir un tracé, dessiner et commenter. Maj + clic ajoute une cible. Pour comparer deux écrans, dupliquer, ouvrir la variante et choisir une branche à copier. Les liaisons utilisent les données de destination.
- Ouvrir [le micro](http://127.0.0.1:5187/?voix). Sélectionner la cible avant la dictée. Maintenir le bouton ou, avec le bouton ciblé, la touche Espace ou Entrée pendant la phrase. Relâcher pour envoyer. Une perte de focus annule la prise. Le MCP peut demander ou abandonner une prise. Seul le relâchement local envoie la commande. La télécommande ne transmet aucun extrait pendant la prise.
- Un autre client MCP peut appeler `terminer_prise` puis `interpreter_prise` avec la prise et la consigne. Si une question revient, transmettre la précision écrite avec la question dans la consigne, ou démarrer une prise avec `reponseA` égal à l’identifiant de la prise précédente. Le serveur rattache la réponse à la demande initiale avec ses sélections, gestes et questions. Un abandon de la réponse restaure la prise précédente. Un changement de version invalide la réponse. Passer la prise, la version et le tour retournés à `appliquer_dictee`. Une question, une interprétation remplacée ou une version périmée bloque la modification. Les outils de proposition manuelle restent disponibles.
- Les commandes npm conservent les écrans, versions et annotations sous `.atelier/<port>`, ignoré par Git. Une instance par dossier. A2UI_DOSSIER permet de choisir le dossier, une valeur vide désactive la sauvegarde. Le son reste en mémoire pendant le traitement. La dernière transcription et les gestes restent accessibles aux clients locaux jusqu’à remplacement, abandon ou arrêt du serveur.

Le processus partage ses surfaces et leur historique entre clients locaux. Il n’authentifie pas les utilisateurs. Ne pas l’exposer sur le réseau. La demande, la surface, la sélection et les annotations sont transmises au modèle, avec les images autorisées par la configuration. Utiliser uniquement des exemples sans données personnelles.

**Projet non officiel.** Il n'émane ni du Service d'information du Gouvernement ni de l'équipe du DSFR, et n'a pas été validé par eux.

## L'idée

A2UI est un protocole ouvert : un agent décrit une interface en JSON, à partir d'un **catalogue** de composants permis, et l'application l'affiche avec ses propres composants. A2UI prévoit qu'on apporte le catalogue de son système de design. Ce dépôt fournit celui du DSFR.

On ne récrit rien de ce qu'A2UI fournit déjà : protocole, validation, moteur de rendu, SDK d'agent.

## Organisation

1. **Le catalogue DSFR** (`catalogues/dsfr/catalogue.json`), au format A2UI : pour chaque composant, ses propriétés, ses règles de composition, sa description pour le modèle, et la correspondance avec le DSFR (classe, composant `@codegouvfr/react-dsfr`, fiche, version).
2. **Les composants React** qui réalisent ce catalogue avec `@codegouvfr/react-dsfr`, enregistrés auprès du moteur React d'A2UI.
3. **Un serveur MCP** qui encapsule le tout : il tient l'état des surfaces, connaît le catalogue et valide chaque changement. Ses outils : lister et décrire les composants, créer une surface (toute la liste de composants en un appel), modifier des composants par leur identifiant, valider, capturer. Le client du SDK reçoit les erreurs de validation et peut demander une correction. Le serveur n'affiche rien : il pousse les changements au moteur de rendu.
4. **Un chatbot de démonstration**, branché sur [Albert](https://albert.api.etalab.gouv.fr), l'API d'IA de l'État : on décrit l'interface ou la maquette voulue, elle s'affiche en composants DSFR, et chaque message suivant la modifie composant par composant. Albert est le modèle par défaut ; l'adresse et le modèle se règlent (API compatible OpenAI), et la clé reste dans une variable d'environnement, jamais dans le dépôt.
5. **Générés à partir du catalogue** : la planche des composants (un exemple par contrat) et des écrans types (messages A2UI + capture).

**Tout ce qui est propre au DSFR vit dans `catalogues/dsfr/`** : le catalogue et ses composants. Le serveur MCP, le chatbot et le moteur de rendu ne connaissent que le catalogue qu'on leur donne.

**Images de design pour le modèle** : la planche peut être jointe aux consignes d'un modèle de vision. Les écrans types sont des ressources MCP. Leur utilité n'est pas acquise ; la comparaison reste à mener.

## Ce qu'il ne contient pas

La validation A2UI est complétée par les règles de composition du catalogue. Rien qui dépende d'une application particulière. Aucune clé d'accès.

## À qui il sert

À tout assistant d'un service de l'État qui doit afficher, dans une conversation, une interface conforme au DSFR.

## Périmètre d'usage du DSFR

Le DSFR est réservé aux sites en `.gouv.fr` et aux applications mobiles de l'État ; chaque site doit être approuvé par le SIG, et un usage hors cadre qui crée une confusion avec un service public expose à des sanctions pénales (modalités d'utilisation du 20 juillet 2026, [systeme-de-design.gouv.fr](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants)). Ce dépôt est destiné aux projets des services de l'État : s'en servir ne donne aucun droit d'employer le DSFR hors de ce cadre. Le bloc-marque « République française » n'est à employer que si le service y a droit.

## Briques reprises

Versions figées dans package.json et package-lock.json.

| Paquet | Version | Licence | Rôle |
| --- | --- | --- | --- |
| `@a2ui/web_core` | 0.18.0 | Apache-2.0 | État des surfaces, liaisons de données, validation |
| `@a2ui/react` | 0.17.1 | Apache-2.0 | Moteur de rendu React |
| `@a2ui/agent` | 0.4.0 | Apache-2.0 | SDK d'agent : enseigne le catalogue au modèle, compile sa réponse en messages |
| `@codegouvfr/react-dsfr` | 1.36.2 | MIT | Composants React du DSFR |

A2UI 1.0. La version 1.36.2 de react-dsfr embarque le DSFR 1.14.2. Voir les [lectures de licences](../essais/etape-0/dsfr/RAPPORT.md).

## Licence

[Licence Ouverte 2.0 (Etalab 2.0)](../LICENSE.md) : réutilisation libre, y compris commerciale, à condition de citer la source.

Elle ne porte que sur ce dépôt. Elle ne donne aucun droit sur le DSFR, dont l'usage reste réservé aux services de l'État (voir plus haut), ni sur les polices Marianne et la marque de l'État.


Le chat et la dictée utilisent la sélection comme repère. Une demande explicite peut aussi viser la page entière ou plusieurs éléments. L’outil MCP `composer` reçoit une liste `operations` de retouches, ajouts, déplacements et retraits. Il valide le résultat du lot avant de publier une version. Pour une proposition, le panneau permet d’annuler ensemble les changements acceptés, notamment deux largeurs de colonnes qui doivent totaliser douze.

Chaque contrat propose `fond` avec onze teintes DSFR et `standard` pour retrouver le fond habituel. Pour la page entière, viser `root`. Les couleurs suivent le thème. Un composant peut conserver des zones internes opaques. Les propriétés et les emplacements admis dépendent du contrat. Pour du contenu statique hors catalogue, utiliser `Libre` avec du HTML nettoyé.

Pour ajouter un composant, `proposer_modifications` et la dictée acceptent l’opération `ajouter_composant` avec `component`, `proprietes`, un parent (par défaut `root`) et une position facultative. Le serveur attribue l’identifiant puis vérifie la composition. Le mode `jourNuit` de `ParametresAffichage` se place à la racine. Il rejoint l’en-tête du service ou crée une rangée en haut de page. Le thème DSFR est une préférence du navigateur, distincte du contenu enregistré de la maquette.

## Choisir le modèle

Au démarrage du serveur, le chat et l’interprétation des dictées utilisent par défaut `gemma-4-31b-it` sur Albert. La transcription audio reste sur Albert avec `whisper-large-v3` et nécessite `ALBERT_API_KEY`. Le serveur lit ces variables dans son environnement. Changer de configuration nécessite un nouveau démarrage.

| Variable | Rôle |
| --- | --- |
| `A2UI_BASE_URL` | Base de confiance de l’API compatible OpenAI, par exemple `http://127.0.0.1:8000/v1`. Le serveur ajoute `/chat/completions`. HTTPS obligatoire hors boucle locale. |
| `A2UI_MODEL` | Nom exact du modèle, obligatoire pour une autre API. Le chat utilise les appels d’outils et la dictée demande une réponse JSON. |
| `A2UI_API_KEY` | Clé dédiée à l’autre API. Omettre pour un serveur local sans authentification. La clé Albert ne lui est jamais envoyée. |
| `A2UI_VISION` | `auto` par défaut, activé seulement pour Gemma 4 sur Albert. `0` interdit toute image, planche comprise. `1` active les images pour un modèle compatible. |

Les anciens noms `ALBERT_MODEL` et `ALBERT_BASE_URL` restent acceptés en second choix. Une autre adresse doit avoir sa propre clé si elle exige une authentification.

En mode visuel, le serveur rend la surface dans un navigateur séparé de 1 440 pixels de large et joint un PNG pleine page. Le bureau, la télécommande et les autres fenêtres restent hors champ. Les états locaux comme le défilement et les panneaux ouverts ne sont pas reproduits. La planche facultative sert de référence distincte. Après une modification par outil, le chat joint le nouveau rendu au tour suivant pour demander un contrôle. La dictée envoie le rendu avant la modification et applique directement le lot validé par le MCP.

Sans capture disponible, la structure des composants reste utilisable. Si le service refuse explicitement les images avec une erreur HTTP 400, 415 ou 422 reconnue, le serveur répète la requête une seule fois sans image et poursuit ce tour de conversation en texte. Le modèle peut se tromper sur le résultat visuel.
