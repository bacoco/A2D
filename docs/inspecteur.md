# Inspecter une sélection avant validation

Dans **Édition**, sélectionner un élément dans la maquette ou sa structure, puis choisir **Inspecter le rendu**. Dans l’éditeur autonome, la commande est accessible en mode **Montrer**. La fiche reste ouverte jusqu’à la fermeture ou à la touche Échap.

Les quatre vues mesurent la maquette à 390 et 1440 pixels CSS, en clair et sombre. Une largeur de 390 px sert à contrôler la page produite. Elle ne garantit pas que toutes les commandes de Shape fonctionnent sur téléphone.

## Ce que montre la fiche

- Le composant A2UI, son identifiant, son parent et ses enfants, l’événement prévu, la destination du parcours et l’adresse du lien HTML.
- Les dimensions, marges, retraits internes, arrondi, couleurs et propriétés typographiques mesurés dans Chromium. Le champ affiche son libellé. L’inspecteur ne lit pas la valeur saisie.
- La variable déclarée et sa portée, du projet à l’élément en passant par l’écran et les parents. En sombre, chaque portée reprend le clair pour les clés absentes. Le navigateur fournit séparément la variable CSS calculée et le style rendu.

Exemple vérifié en mode libre sur le bouton d’un groupe. Le projet déclare un rayon de 3 px. L’exception du bouton demande 21 px en clair et 14 px en sombre. Le bouton hérite bien de la variable CSS de 3 px, mais la règle locale fixe l’arrondi à 21 ou 14 px. La règle du bouton groupé prime désormais sur le rayon global. La fiche permet de repérer cet écart sans changer le thème.

## Comparer

**Comparer le rendu** mesure à nouveau la sélection et la proposition sur des copies temporaires, sans publier. Dans la fenêtre de retouche du bouton, fermer le comparatif ramène à la décision. Dans l’éditeur autonome, la comparaison simule **Tout accepter** pour les opérations encore en attente, en conservant les décisions déjà prises. Un ajout ou un retrait ne possède pas deux versions mesurables. Le détail du lot les présente séparément.

Une alerte signale un changement de destination ou d’événement. Les vues marquées d’un triangle signalent une cible invisible, un débordement horizontal ou du texte potentiellement coupé. Cette dernière vérification compare les tailles visibles et défilables quand le débordement est masqué. C’est un indice à vérifier visuellement. Le navigateur ne suit aucun lien et ne contrôle pas les redirections.

## Pour les clients MCP

L’outil en lecture seule `inspecter_element` prend `surfaceId` et `id`. Pour comparer, ajouter l’identifiant `proposition` de `proposer_retouche` ou `proposer_modifications`. Il renvoie la version, la révision du thème, les alertes et les fiches `avant` et, le cas échéant, `apres`. Chacune expose ses variables par aspect et quatre mesures. Le texte est limité à 160 caractères.

Une seule inspection s’exécute à la fois dans un atelier. Si la page, le thème, les liens ou la proposition changent pendant la mesure, relancer celle-ci. Une fiche ouverte est un instantané daté par sa version. Utiliser **Actualiser les mesures** pour la renouveler.

Le serveur ouvre uniquement les ressources locales de la vue de capture et bloque les chargements externes. Le contenu distant éventuel peut donc manquer. Chromium est lancé sur demande, avec son bac à sable. En cas d’échec, vérifier la construction et le chemin du navigateur via `CHROME_PATH`, puis **Réessayer**. L’inspection fonctionne aussi avec `--mcp`, sans chatbot ni modèle.

## Reproduire les essais

```sh
npm run build
npm test
PORT_ESSAI=15511 CHROME_PATH=/chemin/vers/chromium node essais/atelier/inspecteur.mjs
```

L’essai utilise le port choisi et son suivant. Il contrôle le bouton groupé, le titre, le champ, la carte, le lien modifié, les conflits, la reprise et la retouche d’un bouton dans la télécommande. Le premier scénario lance `serveur.mjs --mcp`. Le second utilise un serveur de test et Playwright pour les vignettes de la retouche existante. Il ne valide pas le lancement de l’utilitaire de capture historique. Les sorties sont conservées dans [inspecteur.txt](../essais/atelier/inspecteur.txt).
