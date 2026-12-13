# Jonction du DSFR et du moteur React A2UI

Essai local du 13 décembre 2026. Node 22.16, A2UI 1.0, DSFR 1.14.2. Aucun appel de modèle.

## Comparaison observée à 1440 × 900

Le témoin est le même écran écrit directement avec react-dsfr. Les mesures de 50 éléments portent sur leurs rectangles et les styles listés dans scripts/mesurer.js. Voir [écarts](sorties/03-ecarts-mesures.txt) et [interactions](sorties/04-navigateur.txt).

- Grille naïve, vue variantes. L’hôte en display contents coupe le sélecteur enfant direct. Les deux colonnes perdent 12 px de chaque côté, la rangée passe de 206 à 182 px. Une règle CSS ciblant l’hôte rétablit ces mesures mais dépend de son balisage. On confie plutôt les div fr-col-N à Grille, qui lit la largeur de chaque Colonne.
- GroupeBoutons. Aucun écart propre au groupe, même avec les hôtes dans les li du montage alternatif. On garde ButtonsGroup et son tableau buttons pour laisser le DSFR produire la liste. Une action reste liée au bouton enfant.
- Onglets. Tabs reçoit un tableau tabs. Chaque libellé vient de l’enfant, buildChild rend le contenu dans le panneau. Le troisième onglet ajouté se sélectionne, la saisie dans le deuxième reste disponible au retour.
- Vue adaptée. 19 hôtes sous main, aucun écart mesuré sur les 50 éléments. Ce contrôle ne compare pas chaque pixel.

## Tests exécutés

34 tests et contrôle des types réussis. Dans src/enfants.tsx, view lit les ComponentNode résolus et suit leurs signaux. Les jetons seuls de la fabrique ne donnent pas les propriétés. Les fonctions de src/dsfr/adaptateur.ts traduisent les énumérations, action en onClick, valeur et setter en nativeInputProps, segments en liens et lignes en data. Les tests de retouche vérifient la nouvelle valeur et la conservation des voisins.

Les 15 contrats Zod avec spec et ComponentCommon produisent le même document par toJson avec ou sans vues React. Le test q5 compare le moteur strict aux contrats relus par @a2ui/agent. Même acceptation de l’écran, mêmes codes et chemins pour sept défauts. La restriction des parents de Page ne suffit pas à imposer Page comme racine. Le [script Node](sorties/05-validation-node.txt) tient 23 composants sans DOM.

Libre fonctionne. DOMPurify en profil HTML retire les scripts, attributs événementiels et lien javascript testés. Observé après insertion et clics, le témoin reste indéfini et les deux accordéons s’ouvrent. Ce profil seul ne confine pas le CSS. Restreindre les balises et attributs dans le produit.

## Rejouer depuis ce dossier

Installation si nécessaire avec npm install --ignore-scripts --save-exact. Exécuter npm run types, npm test puis node scripts/valider-node.mjs. Lancer npm run dev et, dans un autre terminal, sh scripts/mesurer.sh puis sh scripts/verif-navigateur.sh. Arrêter Vite après les mesures. Les sorties numérotées 01 et 02 gardent la trace de l’installation et du premier démarrage.
