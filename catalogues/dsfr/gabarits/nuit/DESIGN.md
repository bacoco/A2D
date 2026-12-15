# DESIGN.md · Nuit

Gabarit inspiré de Linear (linear.app), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 27110 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Conçu pour le sombre : fond presque noir, profondeur par paliers de gris, pas par des ombres.
- Titres très serrés ; une seule couleur, le bleu-violet, pour l’action.
- Panneaux anthracite à filet fin ; aucun dégradé.

## Palette
- Clair : fond #ffffff, texte #1b1c1f, texte secondaire #5f636b, cartes #f5f6f6, séparateurs #e2e4e7.
- Une seule couleur d’action : #5e6ad2 (#828fff en sombre), pour le bouton principal et les liens.
- Sombre : fond #010102, texte #f7f8f8, cartes #0f1011.

## Typographie
- Texte : Inter, servie par Shape.
- Titres en poids 600, interlettrage -0.035em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : titre et chapeau alignés à gauche, image large dessous, puis le texte. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins 8px. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 12px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Précis, retenu, soigné.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Produit : accroche géante alignée à gauche, boutons à gauche, trois panneaux, une section en deux colonnes, puis l’encart à filet.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "fonctions", "detail", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "gauche", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Voir les nouveautés", "priorite": "secondaire"},
  {"id": "fonctions", "component": "Grille", "enfants": ["fonctions_col1", "fonctions_col2", "fonctions_col3"]},
  {"id": "fonctions_col1", "component": "Colonne", "largeur": 4, "enfants": ["fonctions_1"]},
  {"id": "fonctions_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "fonctions_col2", "component": "Colonne", "largeur": 4, "enfants": ["fonctions_2"]},
  {"id": "fonctions_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "fonctions_col3", "component": "Colonne", "largeur": 4, "enfants": ["fonctions_3"]},
  {"id": "fonctions_3", "component": "Carte", "titre": "Lire une réponse", "description": "Chaque décision expliquée en quelques lignes.", "lien": "#reponses"},
  {"id": "detail", "component": "Grille", "enfants": ["detail_g", "detail_d"]},
  {"id": "detail_g", "component": "Colonne", "largeur": 6, "enfants": ["detail_titre"]},
  {"id": "detail_titre", "component": "Titre", "texte": "Pensé pour aller vite", "niveau": 2, "alignement": "gauche"},
  {"id": "detail_d", "component": "Colonne", "largeur": 6, "enfants": ["detail_texte"]},
  {"id": "detail_texte", "component": "Texte", "texte": "Chaque écran montre l’essentiel ; le reste attend d’être demandé.", "taille": "normal"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
