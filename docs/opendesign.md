# Importer une charte OpenDesign

Dans **Style → Importer un design → OpenDesign**, sélectionnez `manifest.json`, `tokens.css` et `DESIGN.md` du paquet. Le guide peut être lu seul. Shape lit les chaînes et les déclarations de variables de premier niveau prises en charge. La feuille source et ses ressources ne sont pas exécutées ni installées.

La liste associe les noms de variables aux rôles de Shape. Une valeur contradictoire du guide est signalée. Choisissez les rôles à modifier. Les polices et dimensions restent en place tant que leur remplacement n'est pas sélectionné. Les polices choisies doivent être disponibles localement. Un rôle de texte qui ne satisfait pas le contraste de 4,5:1 est corrigé et affiché avant accord.

**Comparer sur la page active** affiche les rendus avant et après en clair et en sombre. Si le thème ou la page évolue pendant la comparaison, la validation est refusée. **Actualiser les valeurs** reprend les mêmes fichiers et conserve les choix compatibles. En l'absence de jetons sombres, le rendu sombre précédent est conservé. Appliquer enregistre la charte et sa référence pour les agents, sans effacer les exceptions locales. **Annuler l'import** ou restaurer une version depuis l'historique revient au thème correspondant.

## Paper · résultat du 18 décembre 2026

Paquet [Paper](../essais/opendesign/paper/PROVENANCE.md) d'OpenDesign, révision `b7b1fc18b5e15c70f8fc50b183a04c4325bcea8b`. Le bouton passe du bleu au brun `#8f5d24` alors que le guide préconise `#111111`. La police Geist choisie dans Shape reste en place. Le rayon local du bouton reste à 18 px. Le texte secondaire est corrigé de `#7c7160` à `#786e5d` pour respecter le contraste sur le fond. Le rendu sombre est identique dans le comparatif de la page. Les sources sont sauvegardées par empreinte et restent rééditables. Les quatre écrans, les six liens et deux exceptions locales sont retrouvés après application, réouverture et annulation. Une retouche textuelle conserve la référence de style et les liens.

[Avant, sources d'import existantes](../essais/opendesign/avant.png) · [comparaison claire et sombre](../essais/opendesign/apercu.png) · [page appliquée](../essais/opendesign/apres.png) · [sortie brute de recette](../essais/opendesign/recette.txt) · [contre-expertise Opus 5.5](../essais/opendesign/relecture.txt).

Le test de paquet sombre couvre des valeurs inconnues et une URL distante ignorées. La recette de concurrence refuse un jeton périmé, y compris pendant la validation. Le test restaure une charte classique depuis une charte OpenDesign et conserve son sombre d'origine. Les recettes ont utilisé Chromium sous Linux sans modèle de vision et un serveur de Shape isolé. 151 tests produit, TypeScript et compilation passent.

```sh
npm run build
npm test
node essais/atelier/opendesign.mjs
```
