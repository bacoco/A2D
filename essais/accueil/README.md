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

## Pages et parcours sur le canevas, 19 décembre 2026

Sur le projet Ink Club, le clic sur **Pages** [laissait la maquette affichée](pages-avant.png) en version `df9bdf5`. Le même clic [ouvre maintenant le canevas](pages.png). Le [test Chromium](../atelier/liens-canevas.mjs) utilise un projet jetable à quatre pages, avec le premier lien retiré, en 1 456 × 948 px.

1. Cliquer sur **Relier** sous Ink Club et [repérer le bouton de départ](liens-depart.png). Le projet garde ses cinq liens.
2. Choisir Sessions. Le test vérifie [la confirmation et la flèche](liens-arrivee.png), les six destinations côté MCP et la page réellement ouverte en cliquant sur le bouton dans la maquette.
3. En grille, changer la destination d’un autre bouton et vérifier l’annulation. En vue libre, glisser un bouton sans destination sur sa cible. Une modification concurrente doit rester intacte et être signalée dans les deux modes.
4. Appuyer sur Échap pendant le choix pour l’annuler. Retirer un lien et ouvrir l’ancienne adresse de la carte.

Après la compilation ci-dessus, lancer `node essais/atelier/liens-canevas.mjs`. Le [journal](verification.txt) contient aussi les échecs obtenus en omettant chaque clic séparément.
