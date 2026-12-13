# Catalogue DSFR

Le rendu utilise le DSFR 1.14.2 de react-dsfr. Les fiches courantes dans fiches.json documentent la version publiée sur le site du DSFR. Les contraintes de montage liées aux hôtes A2UI sont expliquées dans le [rapport de jonction](../../essais/etape-0/jonction/RAPPORT.md).

## Lot 1 — écrans de gestion (essai 0b)

Page, Titre, Texte, Bouton, Groupe de boutons, Lien, Champ de saisie, Liste déroulante, Case à cocher, Bouton radio, Tableau, Badge, Tag, Alerte, Onglet, Carte, Fil d'Ariane, Pagination.

## Lot 2 — coquille

En-tête, Pied de page, Navigation principale, Menu latéral, Bloc marque, Liens d'évitement.

## Lot 3 — parcours

Indicateur d'étapes, Formulaire, Mot de passe, Ajout de fichier, Interrupteur, Contrôle segmenté, Curseur, Barre de recherche, Modale, Accordéon, Sommaire, Infobulle.

## Lot 4 — contenu

Tuile, Mise en avant, Mise en exergue, Citation, Contenu médias, Bandeau d'information importante, Transcription, Partage, Sélecteur de langues, Paramètres d'affichage, boutons FranceConnect et ProConnect, Gestionnaire de consentement, Lettre d'information.

## À part

- **Mise en page** : Grille, Colonne, Pile, Conteneur, sur la grille du DSFR.
- **En bêta au DSFR**, marqués comme tels : En-tête connectée, Menu déroulant, Liste déroulante riche, Navigation tertiaire.
- **Écarté** : « Téléchargement de fichier », obsolète au DSFR.
- **`Libre`** : un fragment HTML nettoyé, sans CSS fourni par le modèle, pour une demande que le catalogue ne couvre pas. L'interface s'affiche ; le fragment est signalé « hors catalogue ».

## Pour chaque composant

- son schéma (propriétés, valeurs permises, propriétés obligatoires) ;
- sa description pour le modèle : quand l'employer, quand en préférer un autre ;
- ses parents et enfants permis ;
- en `metadata` : classe DSFR, composant `@codegouvfr/react-dsfr`, lien vers la fiche, état, version du DSFR ;
- son composant React ;
- sa place sur la planche.

## Portée

Les 60 contrats couvrent les lignes des quatre lots, les quatre bêtas, la mise en page, le conteneur Onglets et Libre. Ce nombre inclut un emplacement réservé au bloc-marque. Aucun droit n’est présumé. En-tête et pied de page emploient les classes du DSFR sans sa marque.

Les noms français sont un choix d’implémentation. Le générateur part de contrats.ts et lots.mjs. Les entrées de metadata.extensions.dsfr indiquent le composant, la classe, l’état et le lien vers la [fiche courante](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants) lorsqu’elle existe. Les règles suivantes sont des contraintes du démonstrateur.

- Page est la racine. Elle rend les liens d’évitement, les en-têtes et la navigation avant main, le pied ensuite. Voir [liens d’évitement](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/liens-d-evitement).
- Grille contient des colonnes pour un total de douze unités. GroupeBoutons et Onglets acceptent chacun un seul type d’enfant, selon le montage décrit dans le rapport de jonction. Voir [bouton](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/bouton) et [onglet](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/onglet).
- Le [formulaire](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/formulaire) accepte les champs et éléments énumérés dans lots.mjs. Il n’envoie rien. Les liens et médias sont contrôlés dans controle.mjs. L’exemple de média est local.
- Les bêtas sont des compositions de démonstration avec les composants disponibles et des contrôles HTML. Transcription utilise un accordéon. Le consentement reste local à la vue. La langue choisie ne traduit pas l’application. Les connexions, la recherche, la lettre et l’ajout de fichier ne sont reliés à aucun service métier.
- La planche montre un exemple par entrée, pas toutes les variantes. Aucune certification d’accessibilité ou de conformité n’est déduite des essais.
