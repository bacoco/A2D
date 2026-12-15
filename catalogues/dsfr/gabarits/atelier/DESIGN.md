# DESIGN.md · Atelier

Gabarit inspiré de Figma (figma.com), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 15702 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Interface en noir et blanc, la couleur vient d’aplats pastel pleine largeur.
- Très grands titres en poids léger.
- Coins très arrondis (24 px) sur les cartes et les aplats ; presque aucune ombre.

## Palette
- Clair : fond #ffffff, texte #000000, texte secondaire #5c5c5c, cartes #ffffff, séparateurs #e6e6e6.
- Une seule couleur d’action : #000000 (#ffffff en sombre), pour le bouton principal et les liens.
- Sombre : fond #0d0d0d, texte #ffffff, cartes #141414.

## Typographie
- Texte : Outfit, servie par Shape.
- Titres en poids 340, interlettrage -0.02em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : titre centré, image posée dans un aplat de couleur aux coins arrondis. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins en pastille. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 24px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Sûr de lui et joyeux : un outil sérieux, une couleur ludique.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Joyeux : accroche centrée géante, trois aplats de couleur, une grande phrase mise en exergue, puis l’encart bleu nuit.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "outils", "exergue", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "centre", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "centre"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer gratuitement", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Voir les exemples", "priorite": "secondaire"},
  {"id": "outils", "component": "Grille", "enfants": ["outils_col1", "outils_col2", "outils_col3"]},
  {"id": "outils_col1", "component": "Colonne", "largeur": 4, "enfants": ["outils_1"]},
  {"id": "outils_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "outils_col2", "component": "Colonne", "largeur": 4, "enfants": ["outils_2"]},
  {"id": "outils_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "outils_col3", "component": "Colonne", "largeur": 4, "enfants": ["outils_3"]},
  {"id": "outils_3", "component": "Carte", "titre": "Lire une réponse", "description": "Chaque décision expliquée en quelques lignes.", "lien": "#reponses"},
  {"id": "exergue", "component": "MiseEnExergue", "texte": "Tout le monde avance sur la même page."},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
