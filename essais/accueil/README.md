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
