# Accueil, galerie et captures de l’atelier

Exemple public Ink Club, fenêtre de 1 440 × 940 px, Chrome sous Linux, projet éphémère. Le service utilise le préfixe `/shape/`. Le modèle de conversation est simulé. Le partage de l’onglet est accepté automatiquement par le navigateur d’essai.

| Parcours | Version 521dddb | Version de ce dossier |
| --- | --- | --- |
| Ouvrir les deux volets | [Accueil centré sur le dessin](avant.png) | [Chat, esquisse, comparaison, accès aux maquettes](accueil.png) |
| Comparer les maquettes | Canevas dans une fenêtre séparée | [Vue libre](galerie.png), [déplacement, zoom et liens](canevas.png) puis [édition de la deuxième page](edition.png) |
| Enregistrer un parcours avec images | [Erreur du navigateur dans le volet Maquette](prise-avant.png) | [Enregistrement](prise.png) puis [guide illustré](guide.png) |

Pour retrouver la révision exacte de l’essai, utiliser `git log -1 --format=%H -- essais/accueil/verification.txt`. Le [journal](verification.txt) compare les transferts du script principal et de la feuille de style principale, chacun demandé par les deux volets. Il exclut les autres ressources, le réseau externe et l’authentification. Un transfert nul indique ici que Chrome a réutilisé la ressource.

La [grille de la version bcf4ea7](grille-avant.png) occupait le volet gauche. Après sélection, elle disparaissait sans bouton de retour. Le test ouvre maintenant la page après un déplacement et un zoom. Il contrôle la position au retour par le bouton, puis le retour par Précédent et le lien direct après rechargement.

Le test de sélection échoue si on retire le clic sur **Modifier**. La galerie reste visible. Le test vérifie ensuite la page active côté serveur, son contenu affiché et l’onglet **Édition** de la télécommande. Le contrôle de l’image vérifie le rapport largeur sur hauteur de la maquette recadrée.

```sh
export A2UI_BASE_PATH=/shape/
export CHROME_PATH=/usr/bin/google-chrome
npm run build
node essais/atelier/accueil-duo.mjs
xvfb-run -a env SHAPE_IMAGES=1 node essais/atelier/accueil-duo.mjs
```

## Mes projets

[Avant, en révision aa31f83](projets-avant.png), la création de projet était une petite commande sous le paysage. [Après](projets.png), **Nouveau projet** et **Mes projets** sont les deux premières actions. Le jeu d’essai donne à la première page le nom « Esquisse 8 ». Ce nom apparaît sur la page, jamais à la place du nom du projet.

1. [Ouvrir Mes projets](huit-projets.png), cliquer sur les huit esquisses de « Carnet de voyage », puis sur la deuxième vignette du [canevas](huit-canevas.png). Le client MCP confirme le changement de page.
2. [Commencer un projet](confirmation.png), simuler une coupure avant enregistrement et réessayer. Le [chat](debut.png) reçoit le focus. Le projet précédent apparaît une seule fois dans les [archives](archives.png).
3. Recharger la liste, ouvrir le projet archivé et comparer les quatre pages et les six liens. L’essai utilise le vrai serveur MCP, des projets fictifs et une configuration de conversation simulée.

[Journal](projets.txt) · [Scénario Chrome et MCP](../atelier/accueil-projets.mjs). Compilation sous `/shape/`, Chrome sous Linux, fenêtres de 850 à 1 512 pixels.

## Un lien par objet dans le canevas

Dans Chrome à 1 456 × 948, le projet public Ink Club modifié pour l’essai présente trois boutons groupés sur la première page. Sur `8ea8b34`, [la commande se trouve sous chaque page](objets-avant.png). Le test initial échoue avec quatre poignées de page au lieu de zéro. Dans cette révision, [chaque bouton a son propre rond](objets.png). Après trois dépôts, [le trait sélectionné relie « Mon billet » à Confirmation](troisieme.png). Le test ouvre les trois pages en cliquant sur les vrais boutons. Il contrôle aussi le déplacement et la suppression du seul lien choisi, puis le clic sur un titre.

Le [chat](conversation.png) et le client MCP utilisent un projet éphémère. Le modèle général est simulé. Le traitement des commandes de liens, les appels au serveur et les gestes dans Chrome sont réels. En supprimant l’appel à `valider_plan` de la boucle de contrôle MCP, l’assertion sur les trois destinations échoue dès la première création.

[Journal des vérifications](liens-objets.txt) avec compilation pour `/shape/`. Les captures des deux sections suivantes documentent les versions antérieures du geste.

## Pages et parcours sur le canevas, 19 décembre 2026

Sur le projet Ink Club, le clic sur **Pages** [laissait la maquette affichée](pages-avant.png) en version `df9bdf5`. Le même clic [ouvre maintenant le canevas](pages.png). Le [test Chromium](../atelier/liens-canevas.mjs) utilise un projet jetable à quatre pages, avec le premier lien retiré, en 1 456 × 948 px.

1. Cliquer sur **Relier** sous Ink Club et [repérer le bouton de départ](liens-depart.png). Le projet garde ses cinq liens.
2. Choisir Sessions. Le test vérifie [la confirmation et la flèche](liens-arrivee.png), les six destinations côté MCP et la page réellement ouverte en cliquant sur le bouton dans la maquette.
3. En grille, changer la destination d’un autre bouton et vérifier l’annulation. En vue libre, glisser un bouton sans destination sur sa cible. Une modification concurrente doit rester intacte et être signalée dans les deux modes.
4. Appuyer sur Échap pendant le choix pour l’annuler. Retirer un lien et ouvrir l’ancienne adresse de la carte.

Après la compilation ci-dessus, lancer `node essais/atelier/liens-canevas.mjs`. Le [journal](verification.txt) contient aussi les échecs obtenus en omettant chaque clic séparément.

## Ancien geste de la version 8ea8b34

En version `f92e4d1`, [tirer le bouton](fleche-avant.png) ne traçait aucune flèche. Après la création d’un seul lien au clic, [le canevas affichait tous les liens](liens-avant.png). Les tests distinguent la liste des liens réellement enregistrés par le MCP des flèches visibles à l’écran.

Dans la version `8ea8b34`, [une flèche suit la souris](fleche.png). Le dépôt ne modifie que le bouton concerné. Si la page contient plusieurs actions, [le choix du bouton](fleche-choix.png) précède l’enregistrement. Après le dépôt, [une seule flèche](liens-arrivee.png) apparaît. **Liens** affiche les six flèches du projet de démonstration. Un dépôt au même endroit ne réécrit rien.

Un second essai utilise 40 pages fictives dans une fenêtre de 1 280 × 800 px. Le premier essai du nouveau geste [masquait les commandes au zoom de 20 %](dense-avant.png). Les [40 poignées compactes](dense.png) permettent de tirer une flèche de la première page à la dernière. Le test vérifie les destinations des six boutons.

Après la compilation sous `/shape/`, lancer `node essais/atelier/fleche-canevas.mjs`, puis `node essais/atelier/liens-canevas.mjs`. Les captures utilisent le projet public Ink Club. La [sortie brute](verification.txt) contient les observations sur les deux versions.
