# Versionner une maquette Shape avec le code

Utilisez un dossier dédié dans un dépôt Git local. La commande lit les sauvegardes de l’atelier et les objets de Git. Vous choisissez les fichiers à enregistrer, le message du commit et ce que vous partagez. La commande ne change ni l’index ni la branche et ne contacte aucun serveur.

**Utilisez des données fictives.** Les pages comprennent tous les textes, le modèle de données A2UI, les liens et les images utilisées. Vérifiez aussi les paramètres des URL, les métadonnées des images et les noms de documents avant tout commit. Cet export ne les anonymise pas.

## Premier enregistrement

Depuis la racine de Shape avec Node.js 24 et les dépendances installées, repérez le dossier contenant `atelier.json`. Par défaut, `npm start` utilise `.atelier/5187`. Si vous avez défini `A2UI_DOSSIER`, utilisez sa valeur. L’exemple suppose un dépôt local existant dans `../produit`.

```sh
node versions.mjs exporter .atelier/5187 ../produit/maquette --prd docs/besoins.md
git -C ../produit status --short --untracked-files=all -- maquette
```

L’option facultative `--prd` indique un chemin relatif au dépôt. Vous pouvez la répéter. Shape ne lit pas le document désigné. Répétez les mêmes options à chaque export de l’atelier d’origine.

Après vérification, enregistrez uniquement ce dossier.

```sh
git -C ../produit add -- maquette
git -C ../produit diff --cached -- maquette
git -C ../produit commit --only -m "Première maquette" -- maquette
```

## Comparer et restaurer

Après avoir retouché un bouton dans Shape, relancez l’export puis examinez la différence et les commits qui ont touché ce dossier.

```sh
node versions.mjs exporter .atelier/5187 ../produit/maquette --prd docs/besoins.md
node versions.mjs diff ../produit/maquette
node versions.mjs historique ../produit/maquette
```

Pour rouvrir le dernier commit dans un **nouvel atelier** à côté de l’original, utilisez un dossier qui n’existe pas encore. Le dossier parent doit exister. Ouvrez ensuite ce projet sur un port libre, après `npm run build` si nécessaire.

```sh
node versions.mjs restaurer ../produit/maquette .atelier/relecture HEAD
A2UI_DOSSIER=.atelier/relecture A2UI_PORT=5190 npm start
```

- Remplacez `HEAD` par l’empreinte complète d’un commit donnée par `historique` pour retrouver une version plus ancienne. Sans révision, `restaurer` lit les fichiers présents sur disque, y compris les retouches non enregistrées.
- `diff` compare le dernier commit au dossier sur disque. Un argument supplémentaire choisit le commit de départ. Deux empreintes comparent deux commits.
- Un export identique laisse les fichiers en place. Pour remplacer un export différent, son dossier doit être complet, lisible par Shape et identique au dernier commit et à l’index. Si vous avez des modifications locales, conservez-les et choisissez un autre dossier neuf.
- Les commandes refusent les dossiers imbriqués, les liens symboliques dans le chemin de travail, les fichiers étrangers et les suppressions Git en cours à la destination. Ne modifiez pas le dossier pendant une écriture. Utilisez un dépôt local de confiance, avec les fichiers disponibles sur disque, sans filtre de conversion ni réécriture des fins de ligne.

## Ce que contient le dossier

L’idée du [format de dossier d’OpenPaper](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/README.md#L255-L263) permet de lire les changements page par page. Le format `shape/1` conserve les messages A2UI de Shape.

| Fichier | Contenu |
| --- | --- |
| `shape.json` | Ordre, noms, identifiants et positions des pages, liens, inventaire des ressources et références au PRD. L’empreinte SHA-256 est calculée sur le texte du PRD enregistré dans Shape s’il existe. |
| `pages/<id>.json` | Message A2UI 1.0 `createSurface`, composants et données de la page. |
| `theme.json` | Mode, aspect, gabarit et styles globaux ou propres à une page et à un élément. |
| `images/` | Images importées et utilisées, nommées d’après leur contenu. Les ressources livrées avec le catalogue sont contrôlées par empreinte et restent dans Shape. |

Rouvrez la maquette avec une version compatible de Shape et du catalogue. La restauration vérifie les pages, les liens, le thème et les empreintes des ressources avant de publier le nouvel atelier. Elle crée un historique d’édition neuf. Elle conserve les références au PRD. Pour relire le texte dans Shape, il faudra réimporter le document.

Les discussions, annotations, sélections, archives, propositions, sources de charte, consignes privées, DESIGN.md personnalisé et texte original du PRD restent dans l’atelier d’origine. Une charte appliquée conserve ses valeurs de thème. La copie ne permet pas de reprendre l’édition de la charte. Le format accepte jusqu’à 512 pages, 1 024 fichiers, 5 Mio par fichier et 64 Mio au total. Les limites habituelles des surfaces A2UI s’appliquent.

Pour le [lecteur interactif #2](https://github.com/bacoco/Shape/issues/2), le dossier donne la matière d’un instantané à publier séparément. Pour les [retours de lecture #6](https://github.com/bacoco/Shape/issues/6), l’empreinte du commit, le chemin du dossier et le couple page/élément distinguent les versions du même bouton. La commande ne publie aucun lecteur et ne collecte aucun commentaire.

Shape est un projet non officiel. L’usage du DSFR est réservé aux services de l’État. Le bloc-marque suppose que le service y ait droit.

## Vérification

`node --test essais/produit/versions.test.mjs` crée un dépôt jetable. Le test ouvre Ink Club avec le client MCP local, compare deux exports, retouche un libellé et rouvre les quatre pages et les six liens. Il vérifie aussi l’intégrité du travail local et les refus sur des dossiers altérés. [Sortie brute de l’essai](../essais/produit/versions.txt).
