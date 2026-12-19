# Site de présentation de Shape

[Accueil et film de présentation](https://bacoco.github.io/Shape/) · [25 démonstrations](https://bacoco.github.io/Shape/videos/) · [Les quatre vidéos du canevas](https://bacoco.github.io/Shape/canevas/) · [Galerie](https://bacoco.github.io/Shape/#galerie)

La page [`docs/index.html`](index.html) est le point d’entrée de la présentation sur GitHub Pages. La visite fonctionne sans serveur Shape, sans clé et sans appel à un modèle. Les films incluent la narration française de Nina générée avec Libra-TTS. Les démonstrations utilisent des réponses simulées et des gestes reconstitués.

## Retrouver les fonctions de Shape

| Ce que vous voulez faire | Démonstrations et guides |
| --- | --- |
| Déplacer des pages et afficher les liens | [Canevas libre en vidéo](https://bacoco.github.io/Shape/videos/#libre) · [Guide](canevas.md) |
| Retrouver un écran et l’éditer | [Canevas en vidéo](https://bacoco.github.io/Shape/videos/#canevas) · [Grille et interventions](canevas.md) |
| Décrire une application | [Chat](https://bacoco.github.io/Shape/videos/#dialogue) · [Créer cinq pages](https://bacoco.github.io/Shape/videos/#pages) · [Télécommande et pilotage par MCP](mcp.md) |
| Retoucher par conversation | [Ajouter un composant](https://bacoco.github.io/Shape/videos/#badge) · [Cibler un élément](https://bacoco.github.io/Shape/videos/#cible) · [Changer les couleurs](https://bacoco.github.io/Shape/videos/#palette) · [Annuler](https://bacoco.github.io/Shape/videos/#historique) |
| Dessiner et comparer | [Esquisse](https://bacoco.github.io/Shape/videos/#esquisser) · [Trois variantes](https://bacoco.github.io/Shape/videos/#comparer) · [Catalogue](https://bacoco.github.io/Shape/videos/#catalogue) |
| Corriger une maquette | [Déplacer](https://bacoco.github.io/Shape/videos/#deplacer) · [Redimensionner](https://bacoco.github.io/Shape/videos/#dimensionner) · [Retoucher](https://bacoco.github.io/Shape/videos/#retoucher) · [Inspecter](https://bacoco.github.io/Shape/videos/#inspecteur) · [Remplacer en série](https://bacoco.github.io/Shape/videos/#lot) |
| Appliquer une identité visuelle | [Styles](https://bacoco.github.io/Shape/videos/#styles) · [Charte](https://bacoco.github.io/Shape/videos/#charte) |
| Construire un parcours | [Dupliquer](https://bacoco.github.io/Shape/videos/#dupliquer) · [Relier trois boutons à trois pages](https://bacoco.github.io/Shape/canevas/#relier) · [Chat et MCP · 47 s](https://bacoco.github.io/Shape/canevas/#pilotage) · [Tester](https://bacoco.github.io/Shape/videos/#tester) · [Enregistrer un guide](https://bacoco.github.io/Shape/videos/#guide) |
| Faire relire | [Partager](https://bacoco.github.io/Shape/videos/#partager) · [Commenter](https://bacoco.github.io/Shape/videos/#commenter) |

### Fonctions documentées sans vidéo dédiée

- [Versions Git du projet](versions.md) et [inspection du HTML local](application.md).
- [Interventions de plusieurs clients MCP](canevas.md#pour-les-agents-mcp) et [commandes de la télécommande](mcp.md).
- [Guidage pendant un essai](guidage.md), [revue de conception](opendesign.md) et [illustrations et export autonome](images-autonome.md).

## Vérifier une modification

À la racine du dépôt, lancer les deux commandes suivantes, puis ouvrir [l’aperçu local](http://127.0.0.1:8080/).

```sh
node essais/site/verifier.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Le contrôle des liens reproduit le chemin `/Shape/` utilisé sur GitHub Pages. Garder les chemins relatifs pour que le site fonctionne aussi à la racine d’un autre hébergeur.

Chaque film de `docs/films/` associe une vidéo WebM et des sous-titres WebVTT de même nom. Les images de `docs/videos/images/` permettent d’avancer étape par étape et de suivre la démonstration lorsque le navigateur ne peut pas lire la vidéo. Lors du remplacement d’un film, mettre à jour ses références sur l’accueil et dans `docs/videos/index.html`. Pour les quatre films du canevas, mettre aussi à jour `docs/canevas/index.html`.

## Publier

Avant de pousser sur `main`, exécuter le contrôle des liens ci-dessus et vérifier la lecture dans le navigateur. GitHub Pages publie directement le dossier `/docs` de la branche `main`. Les fichiers du site sont déjà prêts à servir. Le [fichier de configuration](_config.yml) écarte les notes techniques et leurs illustrations de la publication.

Après la publication, ouvrir [le site](https://bacoco.github.io/Shape/) et vérifier le film de présentation, la galerie et la page des vidéos.
