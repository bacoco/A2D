# Essai de jonction — compte rendu du sous-agent qui l'a mené

Écrit le 13 décembre 2026. Ce fichier garde le compte rendu final du sous-agent qui a écrit le code, les tests et les sorties de ce dossier. Il complète `RAPPORT.md`. Niveaux de preuve : **lu**, **test** (test automatisé passé), **observé** (vu dans un navigateur ou une sortie de commande). Aucun modèle d'IA n'a été appelé.

## Verdict

`@a2ui/react` 0.17.1 et `react-dsfr` 1.36.2 tiennent ensemble : **oui, avec deux parades.**
Portée : un écran de 15 composants, Chromium sans fenêtre (`agent-browser`), 1440 px, thème clair, serveur de développement Vite.

## 1. Écarts mesurés — observé

Même écran en trois vues, 50 éléments mesurés (position, taille, 28 styles calculés). Référence : le même écran écrit directement en JSX `react-dsfr`.

- **Avec parades : 0 écart sur 50**, alors que 19 éléments hôtes sont dans la page.
- **Sans parade : une seule cause d'écart, la grille.** L'élément hôte de la colonne s'intercale entre `.fr-grid-row--gutters` et `.fr-col-N` : gouttières perdues (`padding` 12 px → 0), rangée de 206 à 182 px, contenu des colonnes plus large de 24 px.
- Page, Titre, Texte, Alerte, Carte, ChampSaisie, FilAriane, Tableau, Bouton, Onglets, Libre : aucun écart propre. Aucune règle « enfant direct » du DSFR ne traverse leur frontière (lu dans `dsfr.css`).
- Sortie : `sorties/03-ecarts-mesures.txt` ; commande : `sh scripts/mesurer.sh`.

## 2. Parades

- **Enveloppe, retenue pour la Grille** : la Grille écrit elle-même `<div class="fr-col-N">` autour de chaque Colonne ; la largeur est portée par la Colonne et lue par la Grille.
- **Lecture des enfants, retenue pour GroupeBoutons et Onglets** : la fabrique officielle ne donne que des jetons opaques. La voie qui marche est le point d'entrée `view({node, buildChild})` de l'entrée de catalogue : les enfants y sont des `ComponentNode` aux propriétés déjà résolues, avec l'action liée à l'enfant. Cette voie est dans les types publics et le CHANGELOG du paquet, pas dans son README.
- La voie par `context` (marquée dépréciée) est à éviter : propriétés brutes, et l'action partirait avec le `sourceComponentId` du parent et un `context` non résolu (test).
- **Retirer l'élément hôte : impossible.** Aucune option ; `createBinderlessComponentImplementation` rend aussi dans un hôte (test).
- Conséquence : un enfant passé en tableau de propriétés n'est pas rendu par lui-même (ni hôte ni instance React), mais garde son `id` et ses actions.
- Variante « contrat à plat » (`colonnes: [{largeur, enfants}]`) : elle marche avec la fabrique seule, mais une colonne n'a alors plus d'`id` (test).

## 3. Adaptateur — test, observé

Le moteur résout, une fonction pure traduit les noms (`src/dsfr/adaptateur.ts` : `versBouton`, `versChampSaisie`, `versGroupeBoutons`, `versOnglets`, `versFilAriane`, `versTableau`), le composant étale le résultat (`<Button {...versBouton(props)} />`). Le helper `creerComposantParent` (`src/enfants.tsx`) fournit les enfants résolus.

Clic réel sur un Bouton du groupe après saisie réelle de « Grace » : l'enveloppe sort avec `sourceComponentId: "b_valider"` et `context: {"nom":"Grace","fixe":7}`. La saisie écrit bien dans le modèle de données.

## 4. Mise à jour ciblée — observé, test

- Après `updateComponents` d'un seul composant (Alerte, un Bouton du groupe, un Texte dans l'onglet) : l'onglet choisi reste choisi, les saisies restent, mêmes nœuds du DOM.
- Ajouter un onglet par message fonctionne ; le JavaScript du DSFR le prend en charge.
- Le focus conservé n'est prouvé qu'en jsdom.

## 5. Une seule source pour le catalogue — test

Oui : contrats Zod → `toJson()` → `sorties/catalogue.json` → `@a2ui/agent`. Le moteur de rendu et `validatePayload` rendent le même code, le même chemin et le même message sur 8 cas (écran valide accepté ; composant inconnu, valeur hors énumération, nombre hors bornes, propriété inconnue ou absente → `VALIDATION_FAILED` ; `UNALLOWED_PARENT` ; `UNALLOWED_CHILD`). Rejoué dans Node seul : `sorties/05-validation-node.txt`.

Consignes pour le modèle (`promptSnippet`) : 9 270 caractères en Express, 29 660 en JSON direct ; instructions et descriptions françaises présentes dans les deux (`sorties/consignes-*.txt`).

Trois surprises :

1. `.describe()` posé sur le schéma d'un composant est perdu par `toJson()`, sans avertissement. Il faut `spec(schema, {mixins: ['ComponentCommon']})`.
2. Les consignes Express ne disent ni les parents et enfants permis, ni les bornes numériques.
3. Rien n'impose que la racine soit une Page : une racine `Texte` est acceptée des deux côtés.

## 6. Composant `Libre` — test, observé

- Il s'affiche, y compris ajouté après coup par message.
- DOMPurify 3.5.1 retire `<script>`, `onclick`, `onerror`, `href="javascript:"`, `<iframe>`, `<svg>`. Dans le navigateur, après des clics réels sur les éléments piégés, le témoin d'injection reste `undefined`.
- Le JavaScript du DSFR prend en charge un accordéon écrit en HTML brut, initial ou ajouté après coup.
- **Réserve** : les réglages par défaut gardent `<form action="https://…">` et `<img src="https://…">`. À restreindre ; non fait.

## Non vérifié

- Autres largeurs que 1440 px, thème sombre, autre navigateur, page empaquetée (`vite build`).
- Pseudo-éléments, survol, clavier, accessibilité.
- Les autres composants du lot 1 et la Modale ; les listes d'enfants liées aux données lues par un parent.
- Le retrait d'un onglet par message ; un onglet choisi par l'agent.
- `creerComposantParent` face à une future version de `@a2ui/react`.
- Qu'un modèle suive les consignes ; `npm ci` depuis le fichier de verrouillage.
- `npm audit` : 5 alertes « high », toutes dues à zod < 4.6.6, sans correctif (`sorties/08-npm-audit.txt`).

Au moment où le sous-agent a fini : 34 tests passaient et `tsc` était propre.
