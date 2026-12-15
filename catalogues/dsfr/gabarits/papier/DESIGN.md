# DESIGN.md · Papier

Gabarit inspiré de Cursor (cursor.com), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 12778 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Fond crème, encre chaude, aucune ombre ni dégradé.
- Titres en poids normal, serrés ; une seule couleur d’action, l’orange.
- Cartes blanches à filet sur fond crème.

## Palette
- Clair : fond #f7f7f4, texte #5a5852, titres #26251e, texte secondaire #68655d, cartes #ffffff, séparateurs #e6e5e0.
- Une seule couleur d’action : #c94000 (#ff6a1f en sombre), pour le bouton principal et les liens.
- Sombre : fond #181712, texte #c9c7c0, cartes #201f1a.

## Typographie
- Texte : Roboto ; titres : Lora, servie par Shape.
- Titres en poids 400, interlettrage -0.03em.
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
- Calme et éditorial.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Calme et éditorial : accroche à gauche, trois cartes à filet, deux accordéons de détail, puis l’encart aligné à gauche.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "etapes_titre", "etapes", "details_titre", "det1", "det2", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "gauche", "tailleTitre": "tres-grande"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Lire le guide", "priorite": "secondaire"},
  {"id": "etapes_titre", "component": "Titre", "texte": "En trois temps", "niveau": 2, "alignement": "gauche"},
  {"id": "etapes", "component": "Grille", "enfants": ["etapes_col1", "etapes_col2", "etapes_col3"]},
  {"id": "etapes_col1", "component": "Colonne", "largeur": 4, "enfants": ["etapes_1"]},
  {"id": "etapes_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "etapes_col2", "component": "Colonne", "largeur": 4, "enfants": ["etapes_2"]},
  {"id": "etapes_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "etapes_col3", "component": "Colonne", "largeur": 4, "enfants": ["etapes_3"]},
  {"id": "etapes_3", "component": "Carte", "titre": "Lire une réponse", "description": "Chaque décision expliquée en quelques lignes.", "lien": "#reponses"},
  {"id": "details_titre", "component": "Titre", "texte": "Les détails", "niveau": 2, "alignement": "gauche"},
  {"id": "det1", "component": "Accordeon", "titre": "Ce qu’il faut préparer", "enfants": ["det1_r"]},
  {"id": "det1_r", "component": "Texte", "texte": "Indiquez ici les pièces demandées.", "taille": "normal"},
  {"id": "det2", "component": "Accordeon", "titre": "Les délais", "enfants": ["det2_r"]},
  {"id": "det2_r", "component": "Texte", "texte": "Indiquez ici les délais réels du service.", "taille": "normal"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
