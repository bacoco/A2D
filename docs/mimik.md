# Mimik · transmettre un parcours essayé

Le guide illustré complète l'export interactif de Shape. Il raconte les actions effectivement effectuées, avec les images de l'onglet Maquette. Le destinataire ouvre le fichier HTML dans son navigateur, atelier arrêté. Mimik est une extension externe sous licence MIT.

## Guide à partager

| Parcours Ink Club | HTML autonome | Archive éditable dans Mimik |
| --- | --- | --- |
| Inscription puis confirmation | [Guide (4 étapes)](../essais/mimik/parcours-1.html) | [Archive](../essais/mimik/parcours-1.mimik) |
| Retour sans confirmation, champ fictif masqué | [Guide (5 étapes)](../essais/mimik/parcours-2.html) | [Archive expurgée](../essais/mimik/parcours-2.mimik) |

Télécharger le HTML et l'ouvrir localement. L'archive est facultative et sert à reprendre le guide dans l'extension. Conserver cette copie expurgée pour le pilote compagnon [Intention #453](https://github.com/bacoco/Intention/issues/453).

## Reproduire la prise dans Shape

1. Installer [Mimik 1.8.0](https://github.com/westpoint-io/mimik/releases/tag/v1.8.0) dans un profil Chromium de recette. Charger `examples/ink-club.json` dans Shape et ouvrir la maquette en mode **Utiliser**. Laisser la télécommande dans son propre onglet.
2. Dans les réglages Mimik, désactiver la voix et l'IA des étapes et des guides. Choisir **Start capture**, sélectionner l'onglet Maquette et démarrer. Cliquer sur Choose a session, Continue to sign-up, Confirm booking puis Back to Ink Club. Terminer l'enregistrement.
3. Au second passage, ouvrir Sessions puis Sign up, remplir Full name avec un nom fictif, faire défiler jusqu'à Change session, revenir à Sessions puis à l'accueil par Back.
4. Dans le guide, choisir **Edit** et préciser les titres, libellés exacts et destinations. Pour toute valeur visible à masquer, ouvrir l'image dans l'éditeur et couvrir la zone avec **Redact**. Contrôler chaque capture où elle apparaît, y compris les captures suivantes. Le floutage des champs et l'expurgation des images sont des opérations distinctes.
5. Exporter le HTML et le fichier Mimik, puis ouvrir le HTML hors ligne. Contrôler séparément l'archive réimportée avant de la partager.

## Recette du 18 décembre 2026

Shape `4d3ba4f`, Chromium 148.0.0.0, fenêtre 1160 × 840, extension Mimik 1.8.0 (source `3d907433a06184d0e4c00b1650e643672299390d`, SHA-256 du ZIP Chrome `78b50e5a5b5cc2354ccdca1d5ed7e938eb1127da0babab6bda2ef019f97b0a0c`). La version publiée a été utilisée pour l'essai, l'étude initiale citait le code 1.6.0. Les essais supplémentaires du raccord sont sur `d813306`, qui ajoute des vérifications de navigateur à la même application. Les options IA et voix étaient désactivées. Les requêtes externes du contexte Chromium ont été refusées par un proxy local.

| Contrôle | Résultat observé |
| --- | --- |
| Trajet sans extension puis enregistré | `home → sessions → signup → confirmation → home` dans les deux cas, quatre transitions sur quatre, quatre captures, zéro étape manquante ou en double. |
| Deuxième trajet | `home → sessions → signup → sessions → home`, quatre transitions et un clic dans Full name. Cinq captures, zéro étape manquante ou en double. |
| Légendes et titres | Les quatre légendes du premier guide ont été corrigées en 404 ms par script. Les cinq légendes, le titre et les masques du second ont été finalisés en 2 628 ms par script, après réimportation. Ces durées mesurent l'automatisation, le temps manuel n'a pas été mesuré. |
| Masquage | Le témoin apparaissait sur deux images, aux étapes 3 et 4. Masquées dans Mimik. Contrôle du texte et OCR Tesseract sur les cinq images de l'archive et les cinq images HTML. Aucune occurrence lisible du témoin après correction. |
| Lecture hors ligne | Deux profils vierges, sans extension, réseau coupé, Shape arrêté. 4 et 5 images intégrées décodées, légendes dans le bon ordre, zéro requête HTTP(S), télécommande absente. |
| Instantané | Le libellé du bouton d'accueil a été modifié dans le projet de recette ; les empreintes des deux exports du premier guide restent identiques. |
| Relecteur indépendant | Claude Opus 5.5 retrouve les quatre transitions de chaque parcours et le retour sans passer par Confirmation. Il relève trois libellés imprécis et un titre identique. Les exports définitifs intègrent ces corrections. |

Le proxy a refusé les connexions vers `accounts.google.com`, `content-autofill.googleapis.com`, `t1.gstatic.com` et `redirector.gvt1.com`. Le relevé du proxy identifie les hôtes contactés. Le [code de Mimik 1.8.0](https://github.com/westpoint-io/mimik/blob/3d907433a06184d0e4c00b1650e643672299390d/packages/ui/src/common/lib/favicon-url.ts) construit explicitement les URL des icônes de sites sur `t1.gstatic.com/faviconV2` ; les autres connexions ne sont pas attribuées à un composant précis. La lecture des guides exportés fonctionne sans ces ressources.

## Raccord avec le parcours Shape

Les quatre étapes du premier fichier Mimik portent la même URL, les sélecteurs CSS incluent des identifiants générés par React. Le guide relu permet à un lecteur de distinguer les écrans par leurs noms et les boutons par leur libellé. Pour une exploitation automatique, un relevé complémentaire peut utiliser les ancêtres `data-noeud` et `data-enfant` que Shape utilise déjà pour résoudre une interaction.

Dans `mimik-raccord.mjs`, les clics ont été rejoués dans le texte des boutons. Le relevé prend la page active, le composant réellement cliqué, la destination constatée auprès de Shape, la révision du projet et la version de la page source. Il identifie 4/4 transitions de chaque trajet par une clé stable alors que l'archive Mimik seule n'inclut aucun de ces quadruplets (0/4). Le relevé est issu d'un rejeu séparé et ne prétend pas enrichir rétroactivement les captures Mimik. Pour transmettre un guide à un collègue, la procédure actuelle suffit. Garder la possibilité de produire un relevé structuré si un futur usage l'exige.

## Preuves et rejeu

- [Guide brut](../essais/mimik/guide-avant.png), [guide relu et ouvert hors ligne](../essais/mimik/parcours-1-hors-ligne.png), [retour hors ligne](../essais/mimik/parcours-2-hors-ligne.png), [champ masqué](../essais/mimik/masquage-hors-ligne.png).
- [Capture des deux trajets](../essais/mimik/capture.txt), [contrôle des images et légendes](../essais/mimik/hors-ligne.txt), [masquage](../essais/mimik/masquage.txt), [raccord et empreintes](../essais/mimik/raccord.txt), [relecture](../essais/mimik/relecture.txt).

Depuis un clone préparé (`npm ci --ignore-scripts`, `npm run build`), utiliser un Chromium installé ou indiquer son chemin dans `CHROME_PATH`.

```sh
node essais/atelier/mimik-hors-ligne.mjs
node essais/atelier/mimik-raccord.mjs
```

Le premier script ouvre les guides sans Shape ; le second démarre son propre serveur de recette, sans persistance des projets ni appel de modèle, et le ferme. Les captures proviennent d'un navigateur réel piloté avec Playwright. La recette a été exécutée sur Linux, le même parcours reste à vérifier si un navigateur ou une version de Mimik diffère sur un autre poste. Shape ne requiert aucune installation de Mimik. Les guides sont utilisables indépendamment du serveur et des modèles configurés pour Shape.
