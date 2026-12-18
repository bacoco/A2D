# Recevoir les commentaires sur les maquettes partagées

Dans un instantané interactif publié avec la fonction de partage de Shape, choisir **Commenter**. Cliquer sur un composant ou le sélectionner dans la liste des éléments de la page, saisir une remarque et l'ajouter. Le clic de désignation ne déclenche pas la navigation. Revenir au mode normal pour essayer la maquette. Les remarques peuvent être relues, corrigées et retirées. Télécharger le fichier JSON et le transmettre à l'auteur. Les notes sont conservées dans la session du lecteur et une fermeture avant téléchargement est signalée par le navigateur.

Dans la télécommande Shape, ouvrir **Pages → Commentaires partagés**, puis importer le fichier. Les notes sont identifiées par leur projet, leur instantané, leur page, leur composant et leur version. Les notes déjà importées restent uniques. Les commentaires d'un autre projet sont refusés. Les annotations locales et les pages ne changent pas pendant l'import.

- **Retrouvé** : le composant est identifié à la bonne page, avec une origine et une empreinte cohérentes et un historique continu.
- **Déplacé** : le composant identifié a changé de position.
- **À vérifier** : la version ou l'identité est devenue incertaine, par exemple après retrait puis recréation de l'identifiant ou changement de destination.
- **Introuvable** : la page ou le composant a disparu.

Le rattachement manuel conserve le texte et l'origine du retour. Choisir **Préparer une retouche dans le chat** pour sélectionner la cible vérifiée et préparer une demande de proposition. L'auteur valide l'envoi au modèle et la modification proposée. Classer ou rouvrir une remarque est indépendant du rattachement. Les projets anciens gardent les commentaires incertains, notamment si leur historique de composants est tronqué.

## Vérification Ink Club

Avec Shape arrêté, deux navigateurs ont commenté le même bouton et téléchargé les deux fichiers. Une saisie fictive dans le formulaire n'apparaît dans aucun retour. Les commentaires survivent au rechargement du lecteur. Réimporter deux fois le premier fichier puis le second conserve exactement deux notes et l'annotation locale. Le déplacement, la suppression, la recréation, le rattachement explicite et le classement sont vérifiés. L'auteur a préparé une demande, accepté une proposition de libellé et l'a annulée. Les six liens restent intacts. Les notes sont retrouvées à la réouverture de la sauvegarde.

[Lecteur avant](../essais/commentaires/avant.png) · [lecteur équipé de la commande](../essais/commentaires/lecteur-1.png) · [second lecteur](../essais/commentaires/lecteur-2.png) · [retours rattachés au bouton déplacé](../essais/commentaires/apres.png) · [sortie](../essais/commentaires/recette.txt) · [relecture](../essais/commentaires/relecture.txt).

La recette de réseau utilise un hébergement de fichiers local et des navigateurs isolés. 153 tests produit, TypeScript et compilation passent. Les instantanés publiés avant cette évolution restent consultables ; republier une version pour disposer des ancrages de commentaires. La transmission par fichier fonctionne sans service de commentaires centralisé.

```sh
npm run build
npm test
node essais/atelier/commentaires-partages.mjs
```
