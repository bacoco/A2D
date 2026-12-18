# Site de présentation de Shape

[Accueil et film de présentation](https://bacoco.github.io/Shape/) · [22 démonstrations](https://bacoco.github.io/Shape/videos/) · [Galerie](https://bacoco.github.io/Shape/#galerie)

Le dossier [`site/`](../site/) contient tout ce que sert GitHub Pages. La visite fonctionne sans serveur Shape, sans clé et sans appel à un modèle. Les films incluent la narration française de Nina générée avec Libra-TTS. Les démonstrations utilisent des réponses simulées et des gestes reconstitués.

## Vérifier une modification

À la racine du dépôt, lancer les deux commandes suivantes, puis ouvrir [l’aperçu local](http://127.0.0.1:8080/).

```sh
node essais/site/verifier.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Le contrôle des liens reproduit le chemin `/Shape/` utilisé sur GitHub Pages. Garder les chemins relatifs pour que le site fonctionne aussi à la racine d’un autre hébergeur.

Chaque film de `site/films/` associe une vidéo WebM et des sous-titres WebVTT de même nom. Les images de `site/videos/images/` permettent d’avancer étape par étape et de suivre la démonstration lorsque le navigateur ne peut pas lire la vidéo. Lors du remplacement d’un film, mettre à jour ses références sur l’accueil et dans `site/videos/index.html`.

## Publier

Sur GitHub, la source de Pages est **GitHub Actions**. Quand une modification du site, du contrôle ou du workflow arrive sur `main`, [le workflow de publication](../.github/workflows/pages.yml) vérifie les fichiers puis publie uniquement `site/`. On peut aussi le relancer depuis [Actions](https://github.com/bacoco/Shape/actions/workflows/pages.yml) sur `main`.
