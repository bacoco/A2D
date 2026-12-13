# Étape 0 — chantier DSFR : rapport

Essai du 13 décembre 2026. Paquets : `@codegouvfr/react-dsfr` 1.36.2, React et React-DOM 19.3.1, Vite 8.4.2, TypeScript 7.0.2, Node 22.16, npm 10.9.
Navigateur : Chromium sans fenêtre piloté par `agent-browser` 0.28.0, fenêtre de 1440 × 900.

Niveaux de preuve : **lu** (types, code ou documentation lus) · **test exécuté** (commande passée, sortie gardée) · **comportement observé** (constaté dans le navigateur).
Les sorties brutes sont dans `sorties/` ; seuls les chemins personnels y ont été remplacés par `<dépôt>` et `<temp>`.

## Refaire l'essai

```sh
cd essais/etape-0/dsfr
npm ci --ignore-scripts
npm run typecheck                      # tsc --noEmit
npm run build                          # prebuild : react-dsfr optimize-css, puis vite build
npm run preview &                      # http://localhost:5183/ (port strict) ; l'arrêter ensuite par son PID
sh verif-navigateur.sh > sorties/09-navigateur.txt 2>&1
```

Captures : `sorties/planche-1440.png` (planche entière) et `sorties/dynamique-1440.png` (question 4).

## Tableau de correspondance du lot 1

Les imports sont des sous-chemins de `@codegouvfr/react-dsfr` (`/Button` = `@codegouvfr/react-dsfr/Button`). « — » = rien à traduire.
Preuve pour les 18 lignes : types compilés (`sorties/04-tsc.txt`) et rendu constaté avec une propriété de style calculée par composant (`sorties/09-navigateur.txt`, partie 1, `"echecs": []`).

| Lot 1 | react-dsfr ou classes DSFR | Propriétés et variantes principales | À traduire par l'adaptateur (non sérialisable) | Remarque |
| --- | --- | --- | --- | --- |
| Page | pas de composant ; `fr-container` | `fr-container--fluid` (lu) | — | largeur mesurée 1248 px à 1440 |
| Titre | pas de composant ; `fr-h1`…`fr-h6`, `fr-display--xs`…`xl` | la classe se pose sur n'importe quelle balise | — | `fr-h1` mesuré : 40 px, graisse 700 |
| Texte | pas de composant ; `fr-text--lead`, `--xl`, `--lg`, `--md`, `--sm`, `--xs` | `fr-text--bold`, `--light`, `--regular`, `--heavy` ; `fr-text--alt` = Spectral | — | Spectral réellement chargée |
| Bouton | `/Button` | `priority` primary (défaut), secondary, tertiary, « tertiary no outline » ; `size` small, medium, large ; `iconId`, `iconPosition` left/right ; `disabled` ; `type` ; `title` (obligatoire si icône seule) | `children` ; `onClick` (fonction) ; `nativeButtonProps` | `linkProps` en fait un `<a>` et exclut `onClick` |
| Groupe de boutons | `/ButtonsGroup` | `buttons` (obligatoire, ≥ 1) ; `inlineLayoutWhen` never, always, « sm/md/lg and up » ; `alignment` left, center, right, between ; `buttonsSize` ; `buttonsEquisized` ; `isReverseOrder` | les enfants « Bouton » du catalogue deviennent le **tableau** `buttons` | ne prend pas d'enfants React |
| Lien | pas de composant ; `fr-link` | `fr-link--sm`, `--lg` ; icône : `fr-icon-…` + `fr-link--icon-left/right` | — | `link.js` n'est qu'un registre pour routeur |
| Champ de saisie | `/Input` | `label` (obligatoire) ; `hintText` ; `state` default, success, error, info ; `stateRelatedMessage` ; `textArea` ; `disabled` ; `hideLabel` ; `iconId` | valeur, nom, type, `onChange` passent par `nativeInputProps` (ou `nativeTextAreaProps`) ; `addon`, `action` sont des nœuds | |
| Liste déroulante | `/SelectNext` (options en données) ; `/Select` (enfants `<option>`) | `label`, `options` [{value, label, disabled?}] (obligatoires) ; `placeholder` ; `hint` ; `state` default, **valid**, error, info | valeur et `onChange` par `nativeSelectProps` | `SelectNext` dit « valid », les autres « success » ; préférer `SelectNext` |
| Case à cocher | `/Checkbox` | c'est un **groupe** : `options` [{label, hintText?, nativeInputProps}] (obligatoire) ; `legend` ; `orientation` ; `state` ; `small` ; `disabled` | `options[].nativeInputProps` (checked, value, `onChange`) est obligatoire | une seule case = un groupe d'une option |
| Bouton radio | `/RadioButtons` | comme Case à cocher, plus `name` et `options[].illustration` | idem | |
| Tableau | `/Table` | `data` (obligatoire, lignes de cellules) ; `headers` ; `caption` ; `bordered` ; `noScroll` ; `fixed` ; `noCaption` ; `bottomCaption` ; `colorVariant` (17 couleurs) | cellules = nœuds (texte ou composant enfant) | émet l'ancienne structure `div.fr-table > table`, sans `fr-table__wrapper` ; ni tri ni sélection |
| Badge | `/Badge` | `severity` success, info, warning, error, new (facultatif) ; `small` ; `noIcon` ; `as` p/span | `children` | |
| Tag | `/Tag`, `/TagsGroup` | `small` ; `iconId` ; `as` ; trois modes : lien (`linkProps`), sélectionnable (`pressed`), supprimable (`dismissible`) | `onClick` ; `nativeButtonProps` | supprimable : le clic **ne retire pas** le tag, voir question 4 |
| Alerte | `/Alert` | `severity` (obligatoire) info, success, warning, error ; `title` (obligatoire sauf `small`) ; `description` ; `small` ; `closable` ; `as` h2…h6 | `onClose` (facultatif) | la fermeture marche sans rien fournir (4 alertes au lieu de 5 après clic) |
| Onglet | `/Tabs` | `tabs` [{label, content, iconId?, isDefault?, disabled?}] ; `label` | `content` = nœuds enfants ; mode contrôlé : `onTabChange` (fonction) et `children` obligatoires | pas de composant « Onglet » seul : il faut un conteneur « Onglets » |
| Carte | `/Card` | `title` (obligatoire) ; `titleAs` ; `desc` ; `detail` ; `size` ; `horizontal` + `ratio` ; `enlargeLink` (exige `linkProps`) ; `imageUrl` + `imageAlt` ; `shadow`, `background`, `border`, `grey` | `start`, `end`, `footer`, `badge`, `imageComponent` = nœuds | |
| Fil d'Ariane | `/Breadcrumb` | `segments` [{label, linkProps}] et `currentPageLabel` (obligatoires) ; `homeLinkProps` | — (`linkProps` = `{ "href": "…" }`) | |
| Pagination | `/Pagination` | `count` (obligatoire, nombre de pages) ; `defaultPage` (c'est la page **courante**) ; `showFirstLast` | `getPageLinkProps` : **fonction** obligatoire (numéro → lien) | émet `aria-current="true"` |

`linkProps` est sérialisable tant qu'il ne contient que `href`, `target`, `title`. Toute icône est une chaîne (`fr-icon-…` ou `ri-…`).

## Réponses aux questions

**1. Composants du lot 1.** 14 lignes sur 18 ont un composant ; Page, Titre, Texte et Lien n'en ont pas et se font avec des classes (tableau ci-dessus). `fr.cx(...)` vérifie le nom des classes à la compilation.
Preuve : **test exécuté** (`npm run typecheck`, 16 directives `@ts-expect-error` dans `src/types-requis.tsx` prouvent les propriétés obligatoires) → `sorties/04-tsc.txt` ; **comportement observé** → `sorties/09-navigateur.txt` partie 1, `sorties/planche-1440.png`.

**2. Mise en page.** Aucun composant React de grille, conteneur, colonne ou pile : seulement les classes `fr-container`, `fr-grid-row`, `fr-grid-row--gutters`, `fr-col-N`, `fr-col-md-N`, et les espacements `fr-m*-Nw`, `fr-p*-Nw`, tous dans la feuille principale. Le DSFR n'a pas de classe « pile ». `fr.spacing()` et `fr.breakpoints` existent pour du style écrit à la main.
Preuve : **lu** (liste des modules du paquet) → `sorties/14-lectures.txt` ; **comportement observé** : `fr-col-3 / fr-col-3 / fr-col-6` mesurent 306 / 306 / 612 px → `sorties/09-navigateur.txt` (`"colonnes"`).

**3. Chargement sous Vite.** Voir « Marche à suivre » plus bas. Rien n'est copié dans `public/`.
Preuve : **test exécuté** (`npm run build`) → `sorties/07-build-avec-optimisation.txt` ; **comportement observé** (styles, 4 polices chargées, icône chargée, aucune erreur de page, aucune requête en échec) → `sorties/09-navigateur.txt` parties 1, 6, 7, 8 ; même résultat contre `vite` en mode développement → `sorties/13-navigateur-dev.txt`. Scripts du paquet **lus** avant exécution ; leurs effets mesurés → `sorties/06-optimize-css.txt`, `sorties/11-copy-static-assets.txt`.

**4. Rendu dynamique.** Oui, pour ce qui a été essayé. Le JavaScript du DSFR prend en charge les éléments ajoutés après coup (attributs `data-fr-js-*` posés sur les nouveaux éléments) :
- un onglet ajouté à un groupe existant se sélectionne et affiche son contenu ; retirer l'onglet sélectionné ramène au premier ;
- un groupe d'onglets et un accordéon montés après le premier rendu fonctionnent, y compris après démontage puis remontage ;
- les onglets contrôlés (bascule faite par React) fonctionnent aussi.
- **Exception** : un tag supprimable n'est pas retiré. En mode « react », le DSFR émet l'événement `dsfr.dismiss` et un avertissement en console ; c'est à l'application de retirer le tag.
Preuve : **comportement observé**, clics réels → `sorties/09-navigateur.txt` parties 2 à 5, `sorties/dynamique-1440.png`. Code : `src/Dynamique.tsx`.

**5. Propriétés peu sérialisables.** Colonne « À traduire » du tableau. En résumé, l'adaptateur catalogue → React doit :
- fabriquer des **fonctions** : `onClick`, `onChange` (dans `nativeInputProps`, `nativeSelectProps`), `getPageLinkProps`, `onTabChange`, `onClose` ;
- ranger valeur, nom et type dans les objets `native…Props` ;
- transformer des **enfants** du catalogue en **tableaux de propriétés** : `buttons`, `tabs`, `options`, `tags`, `segments`, `data` ;
- rendre des enfants en nœuds React : `content`, `footer`, `start`, `end`, `badge`, cellules.
Preuve : **test exécuté** → `sorties/04-tsc.txt` ; **comportement observé** pour pagination, case à cocher, liste déroulante → `sorties/09-navigateur.txt` partie 5.

**6. Dépendances.** `peerDependencies` de react-dsfr 1.36.2 : seulement `@gouvfr/dsfr-chart` ^1.0.0, **facultative**. **Aucune plage React déclarée** ; le paquet est développé avec React 18.2.0 et emploie `useId` (donc React ≥ 18). MUI, Emotion et tss-react ne sont importés que par `mui/mui.js` et `tss.js` : inutiles pour le lot 1, dont les modules n'importent que `react` et `tsafe`. `@gouvfr/dsfr` n'est **ni exigé ni installé** : une copie du DSFR **1.14.2** est dans `node_modules/@codegouvfr/react-dsfr/dsfr/`.
Preuve : **lu** → `sorties/01-npm-view.txt`, `sorties/03-react-dsfr-package.txt`, `sorties/14-lectures.txt` ; **comportement observé** : la console affiche « dsfr : version 1.14.2 » et tout fonctionne avec React 19.3.1.

**7. Polices et marque.** Les polices sont dans les paquets : 20 fichiers (Marianne × 16, Spectral × 4), dans `@gouvfr/dsfr/dist/fonts` comme dans la copie de react-dsfr.
- `@gouvfr/dsfr` 1.14.2, `LICENSE.md` ligne 1 : contenu « sous licence MIT License, à l'exception de la fonte Marianne », avec renvoi à `doc/legal/cgu.md`.
- `@gouvfr/dsfr` 1.15.4 : `package.json` dit `etalab-2.0` ; `LICENSE.md` ligne 1 renvoie aux modalités d'utilisation ; `README.md` ligne 17 excepte les fontes Marianne ; `doc/legal/cgu.md` (modalités du 20 juillet 2026) ligne 74 soumet les typographies Marianne à des modalités propres, lignes 44, 45 et 60 réservent l'usage aux sites en `.gouv.fr` et aux applications de l'État et citent l'article 433-13 du code pénal.
- Spectral : aucune mention de licence trouvée dans ces fichiers.
- La copie du DSFR dans react-dsfr est livrée **sans** `LICENSE.md` ni `doc/legal`.
Conséquence : **confirmé**. Les polices ne sont pas recopiées dans le dépôt : elles restent dans `node_modules/` et Vite les range dans `dist/`, tous deux ignorés par `.gitignore`. Réserve : un site construit puis mis en ligne diffuse quand même ces polices ; cela relève des modalités d'utilisation, pas du dépôt.
Preuve : **lu** dans les archives npm ; **test exécuté** (`git check-ignore`, `git status`) → `sorties/10-licences.txt`.

**8. Poids** (sortie de `vite build`, taille brute / gzip).

| Cas | CSS | JS de l'application | JS du DSFR (import dynamique) | Sortie |
| --- | --- | --- | --- | --- |
| Après `optimize-css` (17 composants, 9 icônes) — la démonstration | 442,5 ko / 53,8 ko | 371,8 ko / 96,1 ko | 109,3 ko / 28,2 ko | `sorties/07-…` |
| Feuille complète, réglages par défaut de Vite | 2 044 ko / 237 ko | idem | idem | `sorties/05-…` |
| Feuille complète, `--assetsInlineLimit 0` | 784 ko / 101 ko, plus 1 025 icônes SVG (422 ko) chargées à la demande | idem | idem | `sorties/12-…` |

Les 2 Mo du deuxième cas viennent de Vite, qui recopie dans le CSS toute icône de moins de 4 ko. Polices : 20 fichiers émis (1,16 Mo), dont 4 téléchargés par la planche (205 ko). Preuve : **test exécuté**.

## Marche à suivre réelle sous Vite

1. `npm install --ignore-scripts --save-exact @codegouvfr/react-dsfr@1.36.2 react react-dom`. Le paquet n'a **aucun script d'installation** : `--ignore-scripts` ne lui retire rien.
2. Dans `index.html` : `<link rel="stylesheet" href="./node_modules/@codegouvfr/react-dsfr/main.css" />`. Cette feuille importe les icônes puis `dsfr.css` ; Vite suit les `url()` et range polices et icônes dans `dist/assets`.
3. Dans `src/main.tsx`, avant le rendu : `startReactDsfr({ defaultColorScheme: "light" })`, importé de `@codegouvfr/react-dsfr/spa`. Cet appel charge lui-même le JavaScript du DSFR par import dynamique : pas de balise `<script>` à ajouter.
4. Facultatif, **à la main** ou en `predev` / `prebuild` : `npx react-dsfr optimize-css`. Ce n'est **pas** une simple copie : il **réécrit trois fichiers dans `node_modules`** (`dsfr/dsfr.css`, `dsfr/dsfr.min.css`, `dsfr/utility/icons/icons.min.css`) et vide le cache `node_modules/.vite` (ce dernier point : lu). Pour revenir en arrière : `npm ci --ignore-scripts`.
5. À ne **pas** faire sous Vite : `npx react-dsfr copy-static-assets` (voie de Create React App). Essayé pour voir : il échoue sans dossier `public/` ; sinon il y copie 51 fichiers (1,7 Mo, dont les 20 polices), y écrit un `.gitignore` contenant `*`, et, d'après son code (lu, non déclenché ici), réécrit les liens `/dsfr/` d'`index.html` et évalue par `eval` un morceau de `vite.config` si le mot `publicDir` y figure.
6. Favicons du DSFR : non repris, ce sont ceux de la Marianne (projet non officiel).

## Surprises pour `docs/etude.md`, `docs/plan.md` et `catalogues/dsfr/README.md`

1. **Le DSFR réellement employé est le 1.14.2, pas le 1.15.4.** `etude.md` § 5 et le README du catalogue annoncent la 1.15 ; react-dsfr 1.36.2 (publié le 7 décembre 2026) embarque la 1.14.2 (publiée le 17 septembre 2025). La `metadata` « version du DSFR » du catalogue doit dire 1.14.2.
2. **La licence change entre ces deux versions.** `etude.md` écrit « Etalab 2.0, polices Marianne exclues » : vrai du 1.15.4, pas du 1.14.2 embarqué (MIT sauf la fonte Marianne, anciennes conditions d'utilisation).
3. **`@gouvfr/dsfr` 1.15.4 a un script `preinstall`** qui refuse l'installation tant que les modalités ne sont pas acceptées (fichier `.dsfr.yml`, ou variable `DSFR_ACCEPT_LICENSE=1`, ou `npm create @gouvfr/dsfr`). `--ignore-scripts` le saute sans rien dire. Cet essai n'installe pas ce paquet ; si le projet l'installe un jour, c'est une décision du propriétaire.
4. **`optimize-css` ne convient pas tel quel à un moteur piloté par un agent.** Il devine composants et icônes en lisant le code source (`.ts`, `.tsx`, `.js`, `.html`… mais pas `.json`). Un composant ou une icône choisis à l'exécution n'auraient pas leur CSS. Soit on garde la feuille complète (poids ci-dessus), soit on déclare `additionalComponents` dans `package.json` et on écrit les noms d'icônes permis dans un fichier `.ts` du catalogue (lu, non essayé).
5. **Le catalogue ne peut pas être « un composant React par entrée » partout** (`plan.md`, contrat du module, point 2). Onglets, groupe de boutons, cases, radios, tags et fil d'Ariane prennent un tableau de propriétés, pas des enfants. « Onglet » demande un conteneur « Onglets ». Case à cocher et Bouton radio sont des groupes.
6. **Page, Titre, Texte, Lien, Grille, Colonne, Conteneur** n'existent pas dans react-dsfr : le module DSFR devra écrire ces composants lui-même, avec les classes. **Pile** n'a même pas de classe au DSFR.
7. **Types** : `SelectNext.d.ts` emploie l'espace de noms global `JSX`, absent de `@types/react` 19 → `skipLibCheck: true` nécessaire (`sorties/04-tsc.txt`).
8. `plan.md` parle de charger « styles, scripts et polices » : sous Vite cela se réduit à une balise `<link>` et un appel de fonction.

## Non vérifié

- React 18 (seul React 19.3.1 a tourné) ; TypeScript 5 ; tout autre navigateur que Chromium sans fenêtre.
- Thème sombre, petits écrans (repli du fil d'Ariane), clavier, accessibilité.
- Composants des lots 2 à 4 ; Modale et autres composants à script, sauf Onglets, Accordéon et Tag.
- Un fragment HTML brut à classes DSFR (futur composant `Libre`) inséré après coup.
- Remplacer la feuille 1.14.2 par celle du 1.15.4 sous react-dsfr 1.36.2.
- La part de React et celle de react-dsfr dans les 372 ko de JavaScript.
- La licence de Spectral ; la portée juridique des modalités d'utilisation (lecture de textes, pas un avis de droit).
- La documentation react-dsfr.codegouv.studio a été lue par un outil qui la résume, pas mot à mot ; systeme-de-design.gouv.fr n'a pas été consulté.
- `sorties/13-navigateur-dev.txt` vient d'une version antérieure de `verif-planche.js` (elle affichait en plus des octets transférés) ; le reste du scénario est le même.
