# DESIGN.md · Encre

Gabarit inspiré de Vercel (vercel.com), sans en reprendre la marque, le logo, les contenus ni les effets signatures. Source : la fiche DESIGN.md publique de ce site (collection VoltAgent/awesome-design-md, 48203 installations sur getdesign.md le 15 décembre 2026), adaptée aux composants du projet. Contrastes de texte vérifiés à 4,5:1 au moins.

## Direction
- Presque tout en noir sur blanc ; aucune décoration, aucun dégradé.
- Titres serrés en demi-gras, toujours en casse de phrase.
- Cartes blanches cerclées d’un filet très fin ; boutons en pastille, noir pour l’action.

## Palette
- Clair : fond #fafafa, texte #171717, texte secondaire #4d4d4d, cartes #ffffff, séparateurs #ebebeb.
- Une seule couleur d’action : #171717 (#ededed en sombre), pour le bouton principal et les liens.
- Sombre : fond #0a0a0a, texte #ededed, cartes #111111.

## Typographie
- Texte : Geist, servie par Shape.
- Titres en poids 600, interlettrage -0.04em.
- Pas de surtitre (petit libellé au-dessus d’un titre). Chapeau en taille « chapeau ».

## Disposition
- Pages composées (image et texte) : titre et chapeau centrés, image large dessous, puis le texte centré. Le gabarit l’applique aussi aux pages déjà faites.

## Formes
- Boutons : coins en pastille. Un bouton principal et au plus un secondaire par section.
- Cartes : coins 12px. Jamais de carte dans une carte.

## Composants
- En-tête opaque, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux accès rapides.
- Sections : suivre la structure de page ci-dessous ; l’appel final est toujours un encart (MiseEnAvant).

## Ton
- Bref et technique, écrit pour des ingénieurs.
- Phrases courtes, au présent ; un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet.

## Structure de page
Technique : accroche centrée très grande, rangée de quatre tuiles d’accès, une section texte en deux colonnes, puis l’encart noir.

Pour une page de présentation, reprendre cette structure dans cet ordre, avec ces alignements et ces largeurs de colonnes, en adaptant les textes. Les textes ci-dessous ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé, sans chiffre ni qualité absents de la demande. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. Les autres pages (liste, formulaire, détail) gardent l’alignement de l’accroche et le style des cartes. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille ; une Colonne a largeur (sur 12) et enfants.

```json
[
  {"id": "root", "component": "Page", "enfants": ["entete", "accroche", "chapeau", "actions", "acces", "detail", "appel", "pied"]},
  {"id": "entete", "component": "Entete", "titre": "Nom du service"},
  {"id": "accroche", "component": "Titre", "texte": "Vos démarches, simplement.", "niveau": 1, "alignement": "centre", "tailleTitre": "geante"},
  {"id": "chapeau", "component": "Texte", "texte": "Suivez vos dossiers, déposez vos pièces et lisez les réponses au même endroit.", "taille": "chapeau"},
  {"id": "actions", "component": "GroupeBoutons", "enfants": ["commencer", "decouvrir"], "alignement": "centre"},
  {"id": "commencer", "component": "Bouton", "libelle": "Commencer une démarche", "priorite": "primaire"},
  {"id": "decouvrir", "component": "Bouton", "libelle": "Lire la documentation", "priorite": "secondaire"},
  {"id": "acces", "component": "Grille", "enfants": ["acces_col1", "acces_col2", "acces_col3", "acces_col4"]},
  {"id": "acces_col1", "component": "Colonne", "largeur": 3, "enfants": ["acces_1"]},
  {"id": "acces_1", "component": "Tuile", "titre": "Démarches", "lien": "#demarches"},
  {"id": "acces_col2", "component": "Colonne", "largeur": 3, "enfants": ["acces_2"]},
  {"id": "acces_2", "component": "Tuile", "titre": "Dossiers", "lien": "#dossiers"},
  {"id": "acces_col3", "component": "Colonne", "largeur": 3, "enfants": ["acces_3"]},
  {"id": "acces_3", "component": "Tuile", "titre": "Pièces", "lien": "#pieces"},
  {"id": "acces_col4", "component": "Colonne", "largeur": 3, "enfants": ["acces_4"]},
  {"id": "acces_4", "component": "Tuile", "titre": "Aide", "lien": "#aide"},
  {"id": "detail", "component": "Grille", "enfants": ["detail_g", "detail_d"]},
  {"id": "detail_g", "component": "Colonne", "largeur": 5, "enfants": ["detail_titre"]},
  {"id": "detail_titre", "component": "Titre", "texte": "Un seul espace pour tout suivre", "niveau": 2, "alignement": "gauche"},
  {"id": "detail_d", "component": "Colonne", "largeur": 7, "enfants": ["detail_texte"]},
  {"id": "detail_texte", "component": "Texte", "texte": "Chaque dossier garde son historique : pièces envoyées, échanges et décisions, dans l’ordre.", "taille": "normal"},
  {"id": "appel", "component": "MiseEnAvant", "titre": "Prêt à commencer ?", "texte": "Une démarche se commence en ligne, à tout moment."},
  {"id": "pied", "component": "PiedPage"}
]
```
