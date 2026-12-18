# Comparer les écrans et suivre les interventions

[Voir en vidéo comment retrouver et retoucher une page · 38 secondes](https://bacoco.github.io/Shape/videos/#canevas)

Dans l’atelier à deux volets, choisissez **Voir mes pages** sur l’[accueil](../essais/accueil/accueil.png). Le bouton indique le nombre de maquettes disponibles. À tout moment, **Pages → Voir les pages en miniature** ramène à la [galerie](../essais/accueil/galerie.png) dans le volet gauche.

- **Grands aperçus** agrandit les vignettes. Chaque vignette présente le début de la maquette avec son vrai rendu A2UI.
- Cliquez sur une vignette pour tester la page. Pour la retoucher, choisissez **Modifier**. La maquette et l’[onglet Édition](../essais/accueil/edition.png) s’ouvrent ensemble.
- Pour régler les liens de navigation entre pages, ouvrez **Pages → Voir la carte**.
- Pour garder la grille ouverte dans une autre fenêtre, utilisez **Pages → Voir les écrans et les agents** ou ajoutez `?canevas` à l’adresse de l’atelier.

Le canevas indique la version courante, les interventions en cours et les cinq dernières interventions suivies par écran. Une modification faite hors de ce parcours porte la mention « Auteur non renseigné ». Le nom est déclaré par le client. Le numéro court distingue les interventions, y compris celles de deux clients de même nom.

## Pour les agents MCP

1. Appeler `lire_canevas` pour relever la page et sa version, puis `lire_surface` pour identifier le champ.
2. Appeler `commencer_intervention` avec par exemple `{"surfaceId":"home","id":"action_0","champ":"libelle","version":1,"auteur":"Atelier A"}`. Vérifier le texte `avant` et la destination éventuelle. Conserver en privé les trois valeurs `surfaceId`, `intervention` et `jeton` retournées.
3. Transmettre ces trois valeurs à `publier_intervention` avec `texte`, ou à `abandonner_intervention` pour retirer l’annonce. Une annonce ne réserve pas la cible. Une seconde personne peut toujours intervenir.
4. Si nécessaire, envoyer les trois mêmes valeurs à `annuler_intervention`. Seul le champ publié est restauré. Si la cible ou la destination a changé, relire la page et se concerter avant d’intervenir à nouveau. En cas de perte de connexion, consulter `lire_canevas` et rechercher le numéro d’intervention avant de rejouer une écriture.

Les champs pris en charge sont les chaînes simples `texte`, `titre` et `libelle` déjà présentes sur un composant local. Les composants partagés entre pages, les changements de structure et le style restent hors du parcours. Le cœur vérifie avant diffusion que la version modifie uniquement le champ demandé. Toute nouvelle modification du même composant bloque l’annulation, même si son texte est ensuite rétabli. Une autre cible peut évoluer en parallèle. Le serveur contrôle aussi la destination actuelle du lien, l’identité de la page et la session du projet.

Les annonces sont limitées à 32, expirent après dix minutes et disparaissent au redémarrage. Le serveur conserve l’empreinte de la clé avec la version publiée. Avec la sauvegarde activée, l’annulation reste possible après redémarrage tant que la version et sa précédente figurent dans les 50 versions retenues, dans la même session du projet. Une clé perdue ne peut pas être récupérée par le nom d’auteur. Une clé partagée permet à son détenteur d’agir sur cette intervention. L’atelier reste un outil de confiance local. Les commandes historiques comme `retoucher` et `annuler` conservent leurs effets habituels.

## Ce que l’essai vérifie

Le [descriptif d’OpenPaper](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/README.md#L20-L47) présente un canevas libre, la présence des agents et un journal des appels. Ses [tests d’annulation](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/packages/server/test/hub.test.ts#L70-L94) couvrent notamment une intervention recouverte par celle d’une personne. Ces sources ont été lues. OpenPaper et Albert n’ont pas été lancés pour cet essai. Shape propose ici une grille de consultation et l’annulation explicite d’une intervention par son client MCP. Il n’y a ni déplacement libre sur le canevas ni attribution rétroactive des appels ordinaires.

Exécuter les commandes depuis la racine du dépôt avec `CHROME_PATH` défini sur un exécutable Chromium local.

```sh
npm run build
npm test
PORT_ESSAI=15543 node essais/atelier/canevas.mjs
```

[Six essais Node](../essais/produit/canevas.test.mjs) couvrent notamment les homonymes, une retouche manuelle sur la même cible, le changement de destination, la réutilisation d’un identifiant de page, le verrouillage du fichier de sauvegarde et le redémarrage. Les 103 tests de la branche ont réussi.

[Essai Chromium et MCP](../essais/atelier/canevas.mjs) sur [Ink Club](../examples/ink-club.json), avec [sortie brute](../essais/atelier/canevas.txt). Deux clients MCP scriptés interviennent sur deux écrans puis sur le même bouton. Une saisie au clavier est automatisée dans l’éditeur par double-clic pendant la coupure réseau du canevas. Un nouveau client reprend l’intervention avec sa clé. Trois passages en 7 115, 5 082 et 5 803 ms, avec chacun 14 appels MCP explicites hors interface, deux refus attendus, une saisie intercalée, aucune correction, aucune erreur de cible et six liens sur six conservés. Le parcours vérifie aussi l’état vide, les commandes clavier et souris et les largeurs de 360 et 1 280 px.

## Coût de la comparaison

Médianes de trois passages par vue, avec une fenêtre neuve de 1 280 × 850 px. Les quatre écrans ont été complétés par seize copies pour la deuxième série. L’ouverture inclut le chargement du document, les ressources visibles et deux cycles de rendu. La visite complète fait défiler la vue par hauteurs de fenêtre. Les appels comptent les requêtes à `/outil` de la vue, y compris les actualisations.

| Vue | Écrans | Ouverture | Appels à l’ouverture | Visite complète | Appels au total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Carte | 4 | 624 ms | 3 | 644 ms | 3 |
| Canevas | 4 | 1 235 ms | 5 | 1 238 ms | 5 |
| Carte | 20 | 672 ms | 3 | 752 ms | 3 |
| Canevas | 20 | 2 607 ms | 14 | 3 543 ms | 23 |

La carte montre les relations et reste plus rapide à ouvrir. Le canevas monte les vignettes visibles dans des documents isolés, partage le flux du thème et interroge l’activité toutes les secondes. À cette taille, douze maquettes sur vingt au maximum étaient montées ensemble. Le coût varie fortement sur la machine de test. La visite des vingt écrans a pris entre 2 139 et 10 458 ms. Mesurer sur le poste cible avant de généraliser cette vue.

Shape est un projet non officiel. Le DSFR est destiné aux services de l’État. Réserver le bloc-marque aux services qui y ont droit.

## Réinitialisation de la maquette

Lancer aussi `node essais/atelier/parcours-mcp.mjs`. Une intervention ouverte avant de vider une page doit disparaître et sa publication doit être refusée. Le contrôle compare la structure complète de l’écran vidé à celle fournie par le catalogue, puis celle du nouveau projet à la page d’accueil. Il vérifie encore les liens et l’absence d’annonce après réouverture de l’archive.
