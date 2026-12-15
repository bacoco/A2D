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
- Texte : Lato ; titres : EB Garamond, servie par Shape.
- Titres en poids 400, interlettrage -0.02em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : image à gauche sur toute la hauteur, texte à droite. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins 8px. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 12px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Littéraire et chaleureux, phrases posées.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Éditorial : accroche alignée à gauche, une phrase mise en exergue, deux grandes cartes côte à côte, puis l’encart terre cuite.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "exergue", "themes_titre", "themes", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "gauche", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer une démarche", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Voir comment ça marche", "priorite": "secondaire"},
  {"id": "exergue", "component": "MiseEnExergue", "texte": "Une démarche claire commence par une page claire."},
  {"id": "themes_titre", "component": "Titre", "texte": "Deux façons d’avancer", "niveau": 2, "alignement": "gauche"},
  {"id": "themes", "component": "Grille", "enfants": ["themes_col1", "themes_col2"]},
  {"id": "themes_col1", "component": "Colonne", "largeur": 6, "enfants": ["themes_1"]},
  {"id": "themes_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "themes_col2", "component": "Colonne", "largeur": 6, "enfants": ["themes_2"]},
  {"id": "themes_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
