# DESIGN.md · Épure

Gabarit inspiré de la sobriété des sites de produits d’Apple, sans en reprendre la marque, le logo ni les contenus.

## Direction
- Le sujet d’abord : une idée par section, une grande accroche, très peu de texte autour.
- Beaucoup de vide : les sections respirent, rien ne se serre. Pas de cadres dans des cadres.
- Calme et précis : aucun dégradé décoratif, aucune ombre forte, aucun effet gratuit.

## Palette
- Fond #fbfbfd, texte #1d1d1f, texte secondaire #6e6e73, séparateurs #d2d2d7.
- Une seule couleur d’action : le bleu #0071e3 (#2997ff en sombre), pour les boutons et les liens.
- Les fonds alternés de section restent neutres (#f5f5f7). Pas d’autre couleur vive.

## Typographie
- Police du système (San Francisco sur Mac), jamais de police décorative.
- Titre de page très grand et serré (niveau 1, taille géante ou très grande, centré pour une accroche).
- Pas de surtitre (petit libellé en capitales) au-dessus d’un titre.
- Sous-titres en niveau 2, une phrase courte. Chapeau en taille « chapeau », gris secondaire.

## Formes
- Boutons en pastille ; un bouton principal et au plus un secondaire par section.
- Cartes et encarts arrondis (16 px), sans bordure, ombre à peine visible. Jamais de carte dans une carte.
- Champs arrondis avec un filet fin.

## Composants
- En-tête fin et translucide, sans bloc-marque : nom du service, menu court (4 à 6 entrées), au plus deux boutons d’accès rapide.
- Accroche : Titre niveau 1 centré, Texte chapeau, GroupeBoutons.
- Avantages : au plus une Grille par page, trois Colonne, chacune avec une Carte courte (titre de 2 à 4 mots, une phrase).
- Pied de page discret, petits liens gris.

## Ton
- Phrases courtes, concrètes, au présent. Un verbe d’action sur chaque bouton.
- Jamais de chiffres, d’avis, de promesses ni de qualités inventés : n’affirmer que ce que dit la demande ou le projet ; sinon, rester descriptif.

## Structure type (composants A2UI, noms exacts des propriétés)
Pour une page de présentation, suivre cette structure. Les textes ne sont que des exemples de longueur : ne jamais les recopier, écrire chaque texte pour le service demandé. Ajouter les sections dans l’ordre avec composer, sans champ position : chacune va alors d’elle-même à la fin, avant le pied de page. L’en-tête et le pied de page (Entete, PiedPage) sont repris automatiquement du projet : les garder tels quels. Un Bouton n’a que libelle, priorite et action ; une Carte a titre, description et lien ; un Texte a texte et taille.

```json
[
  {"id":"root","component":"Page","enfants":["entete","accroche","chapeau","actions","avantages_titre","avantages","appel","pied"]},
  {"id":"entete","component":"Entete","titre":"Nom du service"},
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
  {"id":"appel","component":"MiseEnAvant","titre":"Prêt à commencer ?","texte":"Une démarche prend en moyenne quelques minutes."},
  {"id":"pied","component":"PiedPage"}
]
```
