# Site de présentation de Shape

[Accueil et film de présentation](https://bacoco.github.io/Shape/) · [22 démonstrations](https://bacoco.github.io/Shape/videos/) · [Galerie](https://bacoco.github.io/Shape/#galerie)

La page [`docs/index.html`](index.html) est le point d’entrée de la présentation sur GitHub Pages. La visite fonctionne sans serveur Shape, sans clé et sans appel à un modèle. Les films incluent la narration française de Nina générée avec Libra-TTS. Les démonstrations utilisent des réponses simulées et des gestes reconstitués.

## Vérifier une modification

À la racine du dépôt, lancer les deux commandes suivantes, puis ouvrir [l’aperçu local](http://127.0.0.1:8080/).

```sh
node essais/site/verifier.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Le contrôle des liens reproduit le chemin `/Shape/` utilisé sur GitHub Pages. Garder les chemins relatifs pour que le site fonctionne aussi à la racine d’un autre hébergeur.

Chaque film de `docs/films/` associe une vidéo WebM et des sous-titres WebVTT de même nom. Les images de `docs/videos/images/` permettent d’avancer étape par étape et de suivre la démonstration lorsque le navigateur ne peut pas lire la vidéo. Lors du remplacement d’un film, mettre à jour ses références sur l’accueil et dans `docs/videos/index.html`.

## Publier

Avant de pousser sur `main`, exécuter le contrôle des liens ci-dessus et vérifier la lecture dans le navigateur. GitHub Pages publie directement le dossier `/docs` de la branche `main`. Les fichiers du site sont déjà prêts à servir. Le [fichier de configuration](_config.yml) écarte les notes techniques et leurs illustrations de la publication.

Après la publication, ouvrir [le site](https://bacoco.github.io/Shape/) et vérifier le film de présentation, la galerie et la page des vidéos.
