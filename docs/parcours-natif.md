# Enregistrer un parcours dans Shape

Depuis l'onglet Maquette, passer en mode **Utiliser**. En bas de la fenêtre, ouvrir **Enregistrer un parcours** et choisir les étapes seules ou les captures de l'onglet. Dans un navigateur compatible avec la capture de l'onglet courant, sélectionner la Maquette dans le dialogue de partage. Le parcours reste utilisable lorsque le navigateur refuse la capture d'écran ou que cette API ne peut pas vérifier l'onglet courant. Aucun modèle, compte ou extension Mimik requis.

Dans la vue à deux volets, partager l’onglet **Shape · Maquette et télécommande**. Shape limite l’image au volet Maquette. Garder la télécommande ancrée pour qu’elle reste hors champ. Si elle flotte au-dessus de la maquette ou si le volet est en partie masqué, utiliser **Deux fenêtres** et partager la maquette seule, ou conserver uniquement les étapes.

Essayer la maquette normalement. La prise associe les clics à la page, au composant, à la version et à la révision du projet. Les actions de navigation obtiennent leur destination du serveur. Un contrôle qui ne constitue pas un lien est décrit sans destination supposée. La pause permet de continuer à naviguer sans ajouter d'étapes. Terminer pour modifier le titre et les légendes, supprimer les étapes ou captures, puis télécharger le HTML et le JSON. Les fichiers sont des instantanés, conservés indépendamment du projet. Le JSON comprend l'identité du projet et les captures encodées. L'utilisateur garde le guide de prise dans son onglet jusqu'à son export ou sa fermeture.

Les champs de saisie sont temporairement masqués dans l'onglet pour produire une trame vérifiée, puis recouverts sur l'image. Le repère de synchronisation évite de publier une trame antérieure. Les champs privés ne sont pas lus dans les métadonnées. Il faut relire les images et retirer celles qui montrent une donnée affichée ailleurs que dans les champs, par exemple un récapitulatif. Les navigateurs implémentent la capture d'écran seulement sur les contextes sécurisés et avec accord de l'utilisateur. En cas de refus, le parcours structuré reste disponible. La capture n'est envoyée à aucun service.

## Recette sur Ink Club

Sur Chromium réel, relever les neuf étapes correspondant aux deux trajets de Mimik, avec une pause, une saisie fictive et des retours. Le navigateur a sélectionné effectivement son propre onglet de maquette. La prise a été relue, les deux fichiers téléchargés puis le serveur arrêté. Le HTML a été ouvert dans un profil hors ligne. L'édition de la légende, la conservation de la source, le changement de projet et le refus de capture ont aussi été contrôlés.

- Avant → [maquette initiale](../essais/parcours/avant.png) sur `16d0ab0`.
- Après → [relecture du guide](../essais/parcours/apres.png), [guide autonome](../essais/parcours/guide.html), [JSON](../essais/parcours/guide.json), [rendu hors ligne](../essais/parcours/guide-hors-ligne.png), [capture pendant le retour avec champ masqué](../essais/parcours/capture-8.jpg).
- [Résultat avec captures](../essais/parcours/recette-images.txt), [contrôle OCR](../essais/parcours/masquage.txt), [refus simulé à 390 px](../essais/parcours/recette-refus.txt), [panneau étroit](../essais/parcours/etroit.png), [première étape dans agent-browser](../essais/parcours/agent-browser.png). Le [contre-essai](../essais/parcours/contre-essai.txt) échoue lorsque l’enregistrement est volontairement mis en pause avant le premier clic.

Les captures ont été réalisées dans Chromium sous Linux avec une vraie source d'onglet. La recette automatisée choisit l'onglet Maquette et l'autre recette simule le refus d'autorisation. Les autres navigateurs et postes restent à vérifier. Les 148 tests produit passent. Les anciens ateliers persistés reçoivent une identité durable au démarrage, avec remplacement atomique de la sauvegarde. La simple lecture d'une sauvegarde pour exporter en Git conserve son comportement.

```sh
npm run build
npm test
SHAPE_IMAGES=1 node essais/atelier/parcours-natif.mjs
SHAPE_REFUS_CAPTURE=1 SHAPE_ETROIT=1 node essais/atelier/parcours-natif.mjs
```

La première recette nécessite un navigateur graphique et utilise l'option Chromium de sélection automatique de son onglet. `CHROME_PATH` permet d'indiquer le navigateur de recette. Les services de modèles ne sont pas sollicités.
