# DESIGN.md · Argile

Gabarit inspiré de Claude (claude.ai), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 54162 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Une publication humaniste plutôt qu’un argumentaire technique : fond crème, beaucoup de marge.
- Titres à empattements en poids normal ; le reste en sans-serif.
- Cartes en aplat crème, sans ombre ni bordure ; une seule couleur d’action, la terre cuite.

## Palette
- Clair : fond #faf9f5, texte #3d3d3a, titres #141413, texte secondaire #6a6862, cartes #efe9de, séparateurs #e6dfd8.
- Une seule couleur d’action : #a3604a (#d88a6f en sombre), pour le bouton principal et les liens.
- Sombre : fond #181715, texte #e8e6df, cartes #252320.

## Typographie
- Texte : Inter ; titres : EB Garamond (avec repli sur les polices du système si elle n’est pas installée).
- Titres en poids 400, interlettrage -0.02em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Formes
- Boutons : coins 8px. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 12px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Accroche : Titre niveau 1, Texte chapeau, GroupeBoutons.
- Avantages : au plus une Grille par page, trois Colonne avec chacune une Carte courte.
- Encart (MiseEnAvant) pour l’appel final ; pied de page discret.

## Ton
- Littéraire et chaleureux, phrases posées.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure type (composants A2UI, noms exacts des propriétés)
Pour une page de présentation, suivre cette structure en adaptant les textes. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille.

```json
[
  {"id":"root","component":"Page","enfants":["accroche","chapeau","actions","avantages_titre","avantages","appel"]},
  {"id":"accroche","component":"Titre","texte":"Vos démarches, simplement.","niveau":1,"tailleTitre":"geante","alignement":"centre"},
  {"id":"chapeau","component":"Texte","texte":"Suivez vos dossiers, déposez vos pièces et recevez les réponses au même endroit.","taille":"chapeau"},
  {"id":"actions","component":"GroupeBoutons","enfants":["commencer","decouvrir"]},
  {"id":"commencer","component":"Bouton","libelle":"Commencer une démarche","priorite":"primaire","action":{"event":{"name":"commencer"}}},
  {"id":"decouvrir","component":"Bouton","libelle":"Voir comment ça marche","priorite":"secondaire","action":{"event":{"name":"decouvrir"}}},
  {"id":"avantages_titre","component":"Titre","texte":"Tout au même endroit.","niveau":2,"alignement":"centre"},
  {"id":"avantages","component":"Grille","enfants":["col_suivi","col_pieces","col_reponses"]},
  {"id":"col_suivi","component":"Colonne","largeur":4,"enfants":["carte_suivi"]},
  {"id":"carte_suivi","component":"Carte","titre":"Suivi en direct","description":"L’état de chaque dossier, à jour.","lien":"#suivi"},
  {"id":"col_pieces","component":"Colonne","largeur":4,"enfants":["carte_pieces"]},
  {"id":"carte_pieces","component":"Carte","titre":"Pièces en un geste","description":"Déposez un justificatif depuis votre ordinateur.","lien":"#pieces"},
  {"id":"col_reponses","component":"Colonne","largeur":4,"enfants":["carte_reponses"]},
  {"id":"carte_reponses","component":"Carte","titre":"Réponses claires","description":"Chaque décision expliquée en quelques lignes.","lien":"#reponses"},
  {"id":"appel","component":"MiseEnAvant","titre":"Prêt à commencer ?","texte":"Une démarche prend en moyenne quelques minutes."}
]
```
