# DESIGN.md · Azur

Gabarit inspiré de Coinbase (coinbase.com), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 13319 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Calme institutionnel : blanc, gris clair, sections sombres possibles.
- Un seul bleu pour l’action ; titres grands en poids normal.
- Cartes à filet, très arrondies (24 px), sans ombre au repos.

## Palette
- Clair : fond #ffffff, texte #5b616e, titres #0a0b0d, texte secondaire #676c72, cartes #ffffff, séparateurs #dee1e6.
- Une seule couleur d’action : #0052ff (#578bfa en sombre), pour le bouton principal et les liens.
- Sombre : fond #0a0b0d, texte #d5d8dd, cartes #16181c.

## Typographie
- Texte : Poppins, servie par Shape.
- Titres en poids 400, interlettrage -0.025em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : image en plein écran, titre et chapeau posés dessus en bas, texte dessous. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins en pastille. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 24px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Calme, institutionnel, digne de confiance.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Institutionnel : accroche à gauche sur 6 colonnes avec les étapes à droite, trois cartes, puis l’encart noir.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "ouverture", "garanties_titre", "garanties", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "ouverture", "component": "Grille", "enfants": ["ouverture_texte", "ouverture_etapes"]},
  {"id": "ouverture_texte", "component": "Colonne", "largeur": 6, "enfants": ["accroche", "chapeau", "actions"]},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "gauche", "tailleTitre": "tres-grande"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer"], "alignement": "gauche"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer", "priorite": "primaire"},
  {"id": "ouverture_etapes", "component": "Colonne", "largeur": 6, "enfants": ["etape1", "etape2", "etape3"]},
  {"id": "etape1", "component": "IndicateurEtapes", "titre": "Créer la demande", "etape": 1, "total": 3},
  {"id": "etape2", "component": "IndicateurEtapes", "titre": "Joindre les pièces", "etape": 2, "total": 3},
  {"id": "etape3", "component": "IndicateurEtapes", "titre": "Recevoir la réponse", "etape": 3, "total": 3},
  {"id": "garanties_titre", "component": "Titre", "texte": "Comment ça marche", "niveau": 2, "alignement": "gauche"},
  {"id": "garanties", "component": "Grille", "enfants": ["garanties_col1", "garanties_col2", "garanties_col3"]},
  {"id": "garanties_col1", "component": "Colonne", "largeur": 4, "enfants": ["garanties_1"]},
  {"id": "garanties_1", "component": "Carte", "titre": "Suivre un dossier", "description": "L’état de chaque demande, au même endroit.", "lien": "#suivi"},
  {"id": "garanties_col2", "component": "Colonne", "largeur": 4, "enfants": ["garanties_2"]},
  {"id": "garanties_2", "component": "Carte", "titre": "Déposer une pièce", "description": "Un justificatif ajouté depuis l’ordinateur.", "lien": "#pieces"},
  {"id": "garanties_col3", "component": "Colonne", "largeur": 4, "enfants": ["garanties_3"]},
  {"id": "garanties_3", "component": "Carte", "titre": "Lire une réponse", "description": "Chaque décision expliquée en quelques lignes.", "lien": "#reponses"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
