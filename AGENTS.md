# Consignes pour les agents

## Lire d'abord

1. [`docs/reprise.md`](docs/reprise.md) : où en est le projet.
2. [`docs/etude.md`](docs/etude.md) : les décisions et toutes les idées.
3. [`docs/plan.md`](docs/plan.md) : le plan d'implémentation.

## Ce qu'est A2DSFR

Un serveur MCP, un chatbot et un moteur de rendu qui pilotent en direct une interface A2UI faite de vrais composants d'un design. Le DSFR est le premier module de design ; le design est interchangeable.

## Règles du propriétaire

- **Ne pas réinventer la roue** : reprendre A2UI, `react-dsfr` et le SDK MCP. N'écrire que ce qui manque.
- **Le design est interchangeable** : aucun nom de composant ni classe d'un design hors de `catalogues/`.
- **Albert** est le modèle par défaut. La clé d'accès vit dans une variable d'environnement : jamais dans le dépôt, les journaux, une issue ou une demande de fusion.
- **Le dépôt est public** (ou va l'être) : rien de privé, pas de détails du dépôt Intention.
- **DSFR** : rappeler son périmètre d'usage (services de l'État) ; projet non officiel ; le bloc-marque seulement si le service y a droit.
- **Licence** : Licence Ouverte 2.0 (Etalab 2.0).
- **Écrire en français**, simplement : documentation, messages de commit, issues.

## Façon de travailler

- **Dire le niveau de preuve** : lu, test exécuté, comportement observé. Un essai contre un modèle simulé n'est pas un résultat d'Albert.
- **Ne pas annoncer « fait » sans l'avoir exécuté.** Garder les sorties brutes des essais dans `essais/`.
- Une demande qui sort du catalogue doit aboutir (composant `Libre`), pas être refusée.
- Travailler sur une branche et ouvrir une demande de fusion ; **ne pas fusionner ni changer les réglages du dépôt** sans demande du propriétaire.
- Figer les versions des dépendances ; installer avec `--ignore-scripts`.
- Ordinateur, grand écran ; pas de travail pour le téléphone à ce stade.
