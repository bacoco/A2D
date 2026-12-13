# Catalogue DSFR

Le premier lot utilise le DSFR 1.14.2 de react-dsfr. Les fiches courantes dans fiches.json documentent la version publiée sur le site du DSFR. Les contraintes de montage liées aux hôtes A2UI sont expliquées dans le [rapport de jonction](../../essais/etape-0/jonction/RAPPORT.md).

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

Chaque règle de composition cite la fiche DSFR dont elle vient.

## À décider

- **Noms des composants** : ceux du DSFR en français (`Bouton`, `FilAriane`) ou ceux de `@codegouvfr/react-dsfr` (`Button`, `Breadcrumb`). Proposition : français, avec la correspondance en `metadata`.
- **Bloc marque** : n'est employé que si le service y a droit.
