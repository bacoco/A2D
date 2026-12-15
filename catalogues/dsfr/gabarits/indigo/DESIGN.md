# DESIGN.md · Indigo

Gabarit inspiré de Stripe (stripe.com), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 21144 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Rigueur éditoriale de la finance : grands titres fins, texte bleu nuit.
- Un seul bouton plein par bande, en pastille indigo ; le secondaire en contour.
- Cartes blanches à ombre bleutée très légère. Pas de dégradé décoratif (c’est la signature du site d’origine).

## Palette
- Clair : fond #ffffff, texte #0d253d, texte secondaire #62728a, cartes #ffffff, séparateurs #e3e8ee.
- Une seule couleur d’action : #533afd (#9d8fff en sombre), pour le bouton principal et les liens.
- Sombre : fond #0b1530, texte #e6ebf5, cartes #1c1e54.

## Typographie
- Texte : DM Sans, servie par Shape.
- Titres en poids 300, interlettrage -0.025em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : texte à gauche, image à droite sur toute la hauteur. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins en pastille. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 12px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Précis et haut de gamme.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Premium : accroche partagée en deux (texte à gauche sur 7 colonnes, carte à droite sur 5), trois cartes à ombre légère, puis l’encart crème.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "ouverture", "offres_titre", "offres", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "ouverture", "component": "Grille", "enfants": ["ouverture_texte", "ouverture_carte"]},
  {"id": "ouverture_texte", "component": "Colonne", "largeur": 7, "enfants": ["accroche", "chapeau", "actions"]},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "gauche", "tailleTitre": "tres-grande"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Nous contacter", "priorite": "secondaire"},
  {"id": "ouverture_carte", "component": "Colonne", "largeur": 5, "enfants": ["apercu"]},
  {"id": "apercu", "component": "Carte", "titre": "Votre espace", "description": "Dossiers, pièces et réponses réunis.", "lien": "#espace"},
  {"id": "offres_titre", "component": "Titre", "texte": "Tout ce qu’il faut pour avancer", "niveau": 2, "alignement": "gauche"},
  {"id": "offres", "component": "Grille", "enfants": ["offres_col1", "offres_col2", "offres_col3"]},
  {"id": "offres_col1", "component": "Colonne", "largeur": 4, "enfants": ["offres_1"]},
  {"id": "offres_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "offres_col2", "component": "Colonne", "largeur": 4, "enfants": ["offres_2"]},
  {"id": "offres_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "offres_col3", "component": "Colonne", "largeur": 4, "enfants": ["offres_3"]},
  {"id": "offres_3", "component": "Carte", "titre": "Lire une réponse", "description": "Chaque décision expliquée en quelques lignes.", "lien": "#reponses"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
