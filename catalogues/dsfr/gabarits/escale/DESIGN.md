# DESIGN.md · Escale

Gabarit inspiré de Airbnb (airbnb.com), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 29557 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- La photo d’abord : les images portent la page, le texte reste court.
- Titres modestes, coins arrondis partout, aucun angle vif.
- Une seule couleur d’action ; une seule ombre, au survol.

## Palette
- Clair : fond #ffffff, texte #222222, texte secondaire #6a6a6a, cartes #f7f7f7, séparateurs #dddddd.
- Une seule couleur d’action : #db304f (#ff5a78 en sombre), pour le bouton principal et les liens.
- Sombre : fond #121212, texte #f2f2f2, cartes #1e1e1e.

## Typographie
- Texte : Plus Jakarta Sans, servie par Shape.
- Titres en poids 600, interlettrage -0.015em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : texte à gauche, image à droite dans un cadre arrondi. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins 8px. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 14px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Chaleureux, accueillant, humain.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Place de marché : accroche à gauche en taille modeste, une barre de recherche, une rangée de quatre cartes de rubrique, puis l’encart.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "recherche", "rubriques_titre", "rubriques", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Trouvez votre démarche.", "niveau": 1, "alignement": "gauche", "tailleTitre": "grande"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "recherche", "component": "BarreRecherche", "libelle": "Rechercher une démarche"},
  {"id": "rubriques_titre", "component": "Titre", "texte": "Par rubrique", "niveau": 2, "alignement": "gauche"},
  {"id": "rubriques", "component": "Grille", "enfants": ["rubriques_col1", "rubriques_col2", "rubriques_col3", "rubriques_col4"]},
  {"id": "rubriques_col1", "component": "Colonne", "largeur": 3, "enfants": ["rubriques_1"]},
  {"id": "rubriques_1", "component": "Carte", "titre": "Logement", "description": "Les démarches liées au logement.", "lien": "#logement"},
  {"id": "rubriques_col2", "component": "Colonne", "largeur": 3, "enfants": ["rubriques_2"]},
  {"id": "rubriques_2", "component": "Carte", "titre": "Famille", "description": "Les démarches liées à la famille.", "lien": "#famille"},
  {"id": "rubriques_col3", "component": "Colonne", "largeur": 3, "enfants": ["rubriques_3"]},
  {"id": "rubriques_3", "component": "Carte", "titre": "Travail", "description": "Les démarches liées au travail.", "lien": "#travail"},
  {"id": "rubriques_col4", "component": "Colonne", "largeur": 3, "enfants": ["rubriques_4"]},
  {"id": "rubriques_4", "component": "Carte", "titre": "Santé", "description": "Les démarches liées à la santé.", "lien": "#sante"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
