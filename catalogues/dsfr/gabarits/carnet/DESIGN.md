# DESIGN.md · Carnet

Gabarit inspiré de Notion (notion.so), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 31436 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Page blanche, beaucoup d’air, une seule couleur d’action : le violet.
- Encart final en jaune pâle, comme une note épinglée.
- Cartes blanches à filet, sans ombre au repos ; boutons à coins doux, jamais en pastille.

## Palette
- Clair : fond #ffffff, texte #1a1a1a, texte secondaire #5d5b54, cartes #ffffff, séparateurs #e5e3df.
- Une seule couleur d’action : #5645d4 (#8b7ff0 en sombre), pour le bouton principal et les liens.
- Sombre : fond #191919, texte #e9e9e7, cartes #202020.

## Typographie
- Texte : Open Sans ; titres : Source Serif 4, servie par Shape.
- Titres en poids 600, interlettrage -0.025em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : titre et chapeau dans un bandeau sombre pleine largeur, image ombrée dessous. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins 8px. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 12px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Confiant et amical.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Amical : accroche centrée, trois cartes en couleurs alternées, une foire aux questions en accordéons, puis l’encart jaune.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "usages_titre", "usages", "faq_titre", "faq1", "faq2", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "centre", "tailleTitre": "tres-grande"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "centre"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer une démarche", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Voir un exemple", "priorite": "secondaire"},
  {"id": "usages_titre", "component": "Titre", "texte": "Ce que vous pouvez faire", "niveau": 2, "alignement": "centre"},
  {"id": "usages", "component": "Grille", "enfants": ["usages_col1", "usages_col2", "usages_col3"]},
  {"id": "usages_col1", "component": "Colonne", "largeur": 4, "enfants": ["usages_1"]},
  {"id": "usages_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "usages_col2", "component": "Colonne", "largeur": 4, "enfants": ["usages_2"]},
  {"id": "usages_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "usages_col3", "component": "Colonne", "largeur": 4, "enfants": ["usages_3"]},
  {"id": "usages_3", "component": "Carte", "titre": "Lire une réponse", "description": "Chaque décision expliquée en quelques lignes.", "lien": "#reponses"},
  {"id": "faq_titre", "component": "Titre", "texte": "Questions fréquentes", "niveau": 2, "alignement": "gauche"},
  {"id": "faq1", "component": "Accordeon", "titre": "Faut-il créer un compte ?", "enfants": ["faq1_r"]},
  {"id": "faq1_r", "component": "Texte", "texte": "La réponse dépend du service : indiquez ici ce qu’il demande.", "taille": "normal"},
  {"id": "faq2", "component": "Accordeon", "titre": "Où retrouver mes pièces ?", "enfants": ["faq2_r"]},
  {"id": "faq2_r", "component": "Texte", "texte": "Indiquez ici où le service les conserve.", "taille": "normal"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
