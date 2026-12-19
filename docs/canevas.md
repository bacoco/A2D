# Organiser, modifier et relier les pages sur le canevas

[Les trois vidéos du canevas](https://bacoco.github.io/Shape/canevas/) · [Vue libre · 32 s](https://bacoco.github.io/Shape/canevas/#libre) · [Grille · 38 s](https://bacoco.github.io/Shape/canevas/#canevas) · [Relier deux pages · 31 s](https://bacoco.github.io/Shape/canevas/#relier)

Dans la télécommande, cliquez sur **Pages**. Le canevas s’ouvre dans le volet de la maquette. Depuis l’[accueil](../essais/accueil/accueil.png), cliquez sur **Canevas**. Vous pouvez aussi ajouter `?canevas` à l’adresse de l’atelier à deux volets.

![Quatre pages du projet Ink Club sur le canevas avec les liens](../essais/accueil/canevas.png)

- **Organiser**. Faites glisser le titre d’une page pour la déplacer. Sa position est enregistrée dans le projet.
- **Explorer**. Faites glisser le fond pour vous déplacer. Zoomez à la molette ou avec les boutons − et +. Le bouton de cadrage à droite d’un titre centre cette page. **Tout voir** cadre l’ensemble.
- **Relier deux pages**. En vue libre ou en grille, maintenez **Relier** sous la page de départ. [Faites glisser la flèche](../essais/accueil/fleche.png) jusqu’à la maquette souhaitée. Son contour devient bleu. Relâchez pour enregistrer. Si plusieurs boutons peuvent ouvrir une page, [choisissez le bouton](../essais/accueil/fleche-choix.png) et confirmez la destination. Si la page ne contient aucune action, ajoutez d’abord un bouton ou un lien.
- **Vérifier**. [Une seule flèche](../essais/accueil/liens-arrivee.png) apparaît en vue libre pour montrer le résultat. Un nouveau dépôt sur la même destination ne modifie rien. Échap ou un dépôt en dehors des autres pages annule le geste. À faible zoom, la poignée reste accessible sur le bord droit.
- **Relier par clic ou retirer un lien**. Cliquez sur **Relier**, choisissez le [bouton à relier](../essais/accueil/liens-depart.png), puis cliquez sur la page d’arrivée. **Retirer le lien** rétablit l’action d’origine.
- **Afficher les liens**. En vue libre, activez **Liens** pour tracer les flèches et repérer les boutons marqués **À relier**. Faites glisser l’un de ces boutons sur la page d’arrivée. Les anciens liens `?carte` ouvrent cette vue.
- **Tester et modifier**. Cliquez sur un aperçu pour ouvrir la page ou sur **Modifier** pour passer à l’[édition](../essais/accueil/edition.png). **Retour au canevas** ou le bouton **Précédent** du navigateur retrouvent le cadrage précédent.
- **Comparer**. Choisissez **Grille** puis **Grands aperçus**. Une vignette rend le début de la page avec ses composants A2UI. Pour suivre les interventions dans une fenêtre séparée, utilisez **Pages → Voir les écrans et les agents** ou `?canevas&suivi`.

Le canevas indique la version courante, les interventions en cours et les cinq dernières interventions suivies par écran. Une modification faite hors de ce parcours porte la mention « Auteur non renseigné ». Le nom est déclaré par le client. Le numéro court distingue les interventions, y compris celles de deux clients de même nom.

## Pour les agents MCP

Pour déplacer une page, appeler `lire_canevas` et reprendre sa `revision` dans `placer_page` avec `canevas: true`, `surfaceId`, `x` et `y`. Les coordonnées peuvent être négatives. La réponse donne la nouvelle `revisionCanevas`. Sans `canevas: true`, la commande conserve les coordonnées historiques de la carte pour les anciens clients MCP. Ces coordonnées ne déplacent pas les pages du canevas. Pour demander aussi les rendus, utiliser `lire_canevas` avec `{"apercus":true}`. Les 24 premières pages sont candidates dans la limite de 1 Mo au total. Lire les surfaces manquantes avec `lire_surface`.

Pour relier un bouton, lire `lire_parcours` pour identifier la page et le bouton, puis `lire_projet` pour obtenir la révision et les liens explicites. Dans `valider_plan`, transmettre cette révision, `pages: []` et la liste complète des liens en remplaçant uniquement la destination du bouton choisi. Relire le projet et tester le bouton.

### Retoucher un texte et suivre les interventions

1. Appeler `lire_canevas` pour relever la page et sa version, puis `lire_surface` pour identifier le champ.
2. Appeler `commencer_intervention` avec par exemple `{"surfaceId":"home","id":"action_0","champ":"libelle","version":1,"auteur":"Atelier A"}`. Vérifier le texte `avant` et la destination éventuelle. Conserver en privé les trois valeurs `surfaceId`, `intervention` et `jeton` retournées.
3. Transmettre ces trois valeurs à `publier_intervention` avec `texte`, ou à `abandonner_intervention` pour retirer l’annonce. Une annonce ne réserve pas la cible. Une seconde personne peut toujours intervenir.
4. Si nécessaire, envoyer les trois mêmes valeurs à `annuler_intervention`. Seul le champ publié est restauré. Si la cible ou la destination a changé, relire la page et se concerter avant d’intervenir à nouveau. En cas de perte de connexion, consulter `lire_canevas` et rechercher le numéro d’intervention avant de rejouer une écriture.

Les champs pris en charge sont les chaînes simples `texte`, `titre` et `libelle` déjà présentes sur un composant local. Les composants partagés entre pages, les changements de structure et le style restent hors du parcours. Le cœur vérifie avant diffusion que la version modifie uniquement le champ demandé. Toute nouvelle modification du même composant bloque l’annulation, même si son texte est ensuite rétabli. Une autre cible peut évoluer en parallèle. Le serveur contrôle aussi la destination actuelle du lien, l’identité de la page et la session du projet.

Les annonces sont limitées à 32, expirent après dix minutes et disparaissent au redémarrage. Le serveur conserve l’empreinte de la clé avec la version publiée. Avec la sauvegarde activée, l’annulation reste possible après redémarrage tant que la version et sa précédente figurent dans les 50 versions retenues, dans la même session du projet. Une clé perdue ne peut pas être récupérée par le nom d’auteur. Une clé partagée permet à son détenteur d’agir sur cette intervention. L’atelier reste un outil de confiance local. Les commandes historiques comme `retoucher` et `annuler` conservent leurs effets habituels.

## Ce que l’essai vérifie

Le [descriptif d’OpenPaper](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/README.md#L20-L47) présente un canevas libre, la présence des agents et un journal des appels. Ses [tests d’annulation](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/packages/server/test/hub.test.ts#L70-L94) couvrent notamment une intervention recouverte par celle d’une personne. Ces sources ont été lues. OpenPaper et Albert n’ont pas été lancés pour cet essai. Shape gère le placement libre des pages, leur aperçu et les interventions déclarées sur ses propres composants. Les modifications de composants se font dans la page ouverte. Shape ne reconstitue pas les auteurs des appels ordinaires.

Exécuter les commandes depuis la racine du dépôt avec `CHROME_PATH` défini sur un exécutable Chromium local.

```sh
npm run build
npm test
PORT_ESSAI=15543 node essais/atelier/canevas.mjs
```

[Neuf essais Node](../essais/produit/canevas.test.mjs) couvrent notamment les homonymes, une retouche manuelle sur la même cible, le changement de destination, la réutilisation d’un identifiant de page, le verrouillage du fichier de sauvegarde et le redémarrage. Les essais couvrent aussi les aperçus, les destinations et l’indépendance des deux dispositions. Le [parcours en navigateur](../essais/accueil/README.md) vérifie le canevas libre.

[Essai Chromium et MCP](../essais/atelier/canevas.mjs) sur [Ink Club](../examples/ink-club.json), avec [sortie brute](../essais/atelier/canevas.txt). Deux clients MCP scriptés interviennent sur deux écrans puis sur le même bouton. Une saisie au clavier est automatisée dans l’éditeur par double-clic pendant la coupure réseau du canevas. Un nouveau client reprend l’intervention avec sa clé. Trois passages en 7 115, 5 082 et 5 803 ms, avec chacun 14 appels MCP explicites hors interface, deux refus attendus, une saisie intercalée, aucune correction, aucune erreur de cible et six liens sur six conservés. Le parcours vérifie aussi l’état vide, les commandes clavier et souris et les largeurs de 360 et 1 280 px.

## Mesures initiales sur la grille de la PR 14

Ces chiffres précèdent le canevas libre et le regroupement des requêtes. Ils décrivent la version testée dans le journal historique.

Médianes de trois passages par vue, avec une fenêtre neuve de 1 280 × 850 px. Les quatre écrans ont été complétés par seize copies pour la deuxième série. L’ouverture inclut le chargement du document, les ressources visibles et deux cycles de rendu. La visite complète fait défiler la vue par hauteurs de fenêtre. Les appels comptent les requêtes à `/outil` de la vue, y compris les actualisations.

| Vue | Écrans | Ouverture | Appels à l’ouverture | Visite complète | Appels au total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Carte | 4 | 624 ms | 3 | 644 ms | 3 |
| Canevas | 4 | 1 235 ms | 5 | 1 238 ms | 5 |
| Carte | 20 | 672 ms | 3 | 752 ms | 3 |
| Canevas | 20 | 2 607 ms | 14 | 3 543 ms | 23 |

Dans cette ancienne version, la carte séparée affichait les relations et s’ouvrait plus vite. Le canevas monte les vignettes visibles dans des documents isolés, partage le flux du thème et interroge l’activité toutes les secondes. À cette taille, douze maquettes sur vingt au maximum étaient montées ensemble. Le coût varie fortement sur la machine de test. La visite des vingt écrans a pris entre 2 139 et 10 458 ms. Mesurer sur le poste cible avant de généraliser cette vue.

Shape est un projet non officiel. Le DSFR est destiné aux services de l’État. Réserver le bloc-marque aux services qui y ont droit.

## Réinitialisation de la maquette

Lancer aussi `node essais/atelier/parcours-mcp.mjs`. Une intervention ouverte avant de vider une page doit disparaître et sa publication doit être refusée. Le contrôle compare la structure complète de l’écran vidé à celle fournie par le catalogue, puis celle du nouveau projet à la page d’accueil. Il vérifie encore les liens et l’absence d’annonce après réouverture de l’archive.
