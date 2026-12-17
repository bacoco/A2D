# Partager une maquette interactive

Dans la télécommande, ouvrez **Pages**, puis choisissez **Exporter la maquette interactive**. Vérifiez la destination affichée et utilisez **Ouvrir le lien** ou **Copier le lien**. Chaque export crée une nouvelle adresse. Les exports précédents gardent leurs pages, liens, images, styles et données de démonstration utilisées par le rendu.

Les destinataires ouvrent l’URL dans leur navigateur. La navigation, l’historique et les saisies restent propres à la session de chaque lecteur. Un rechargement réinitialise les saisies. Le mode **Utiliser** dans la télécommande continue de piloter le projet dans l’atelier.

## Configurer l’hébergement

Préparez un dossier que Shape peut écrire et que votre serveur statique peut lire. Shape prépare les fichiers dans le dossier parent avant de les publier d’un seul bloc. Ces deux dossiers doivent être sur le même volume et accessibles en écriture à Shape. Configurez le serveur statique pour servir uniquement le dossier publié, avec `index.html` pour chaque adresse terminée par `/`. Si les destinataires doivent s’authentifier, configurez l’accès sur le serveur statique.

Construisez Shape avec Node.js 24 et configurez le dossier et son URL avant de lancer l’atelier.

```sh
npm ci --ignore-scripts
npm run build
A2UI_EXPORT_DIR=/srv/shape-publications/maquettes \
A2UI_EXPORT_URL=https://intranet.example/essais/maquettes/ \
npm run atelier
```

Dans cet exemple, votre serveur doit servir `/srv/shape-publications/maquettes/` à l’adresse `https://intranet.example/essais/maquettes/`. Shape ajoute un dossier `maquette-…` par publication. Le lecteur est servi par cet hébergement de fichiers, indépendamment de l’atelier. L’accès à l’atelier donne le droit de publier vers la destination configurée. Gardez l’atelier sur le bouclage local ou réservez son accès aux personnes autorisées à publier.

Depuis un autre appareil sur le réseau des destinataires, ouvrez l’URL copiée après l’arrêt de Shape. Vérifiez une image, un changement de page, le retour et une saisie. Si la publication échoue, corrigez la cause affichée puis relancez-la depuis **Pages**.

## Recette du ticket #2

L’essai automatique utilise Python 3 comme serveur de fichiers et deux processus Chromium isolés, avec des fenêtres de 1 040 px et 390 px. L’adresse de recette `http://maquettes.shape.test:<port>/intranet/maquettes/` est résolue en boucle locale le temps de l’essai. Elle n’est pas accessible depuis un autre appareil.

```sh
npm test
npm run build
node essais/atelier/export-interactif.mjs
```

Le scénario est reproductible après construction de la révision initiale `71b791d4d2aede4df4ea1c001b2cbd74f1dc2979` dans un autre worktree. Pour la comparaison, passez le chemin de ce worktree dans `SHAPE_EXPORT_AVANT`. Pour reproduire les captures avec `agent-browser`, définissez `SHAPE_EXPORT_PREUVES` vers le dossier de sortie et `SHAPE_EXPORT_CDP` sur un port libre.

- [Avant, onglet Pages](../essais/export/avant.png) et [sortie brute](../essais/export/avant.txt).
- [Après, le lien apparaît dans Pages](../essais/export/apres.png) et [sortie brute](../essais/export/apres.txt).
- [Lecteur après l’arrêt complet de Shape](../essais/export/lecteur.png).

Le 17 décembre 2026, le même parcours a aussi été exécuté sur la révision `48c1d4d8e20f0ed70f17d9cd1b4f665358a0bf15` avec Nginx et un navigateur Chrome de recette dans deux conteneurs distincts, sur un réseau Docker interne. Nginx servait le dossier publié sous `/intranet/maquettes/`. Après l’arrêt de Shape, le navigateur à 390 px a ouvert les deux versions, parcouru les trois pages et retrouvé sa propre saisie après deux retours. Le journal de Nginx confirme les deux réponses HTTP 200 au navigateur de recette.

[Capture du navigateur de recette](../essais/export/navigateur-reseau-prive.png) · [Sortie brute et requêtes Nginx](../essais/export/reseau-prive.txt)

La recette utilise une destination temporaire privée sur un seul serveur. La vérification depuis un appareil sur le réseau de l’hébergement final reste à effectuer après configuration de cette destination.
