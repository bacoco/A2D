# Comparaison des variantes : agrandir, se reconnecter, choisir

18 décembre 2026. Révision de départ : `80bef7d` (main). Le signalement sur l'instance de test montrait deux télécommandes imbriquées après « Agrandir », puis le message « Outil indisponible » après « Choisir B ». Le statut HTTP de la requête distante n'a pas été enregistré. La recette reproduit les deux symptômes avec un proxy local, sans utiliser le projet de l'utilisateur.

## Résultat attendu

Agrandir ou voir l'original doit présenter uniquement la page choisie dans le comparateur, à côté de la télécommande existante. Une redirection ou une proposition expirée doit afficher une erreur explicite. Après un refus d'authentification HTTP 401, la reconnexion doit permettre de retrouver le lot de trois propositions et d'appliquer le choix, sans écriture sur le projet avant cette décision.

## Captures de la recette

| Situation | Avant | Après |
| --- | --- | --- |
| Un proxy redirige l'ancienne URL racine de l'aperçu vers l'accueil | [Deux télécommandes](avant-redirection.png) | [La variante C seule dans le comparateur](apres-redirection.png) |
| Un proxy répond 401 à la sélection B | [Message générique](avant-choix-session-expiree.png) | [Lien de reconnexion](apres-choix-session-expiree.png), puis [B réellement appliquée](apres-reconnexion-et-choix.png) |
| Une redirection inattendue se produit aussi sur la nouvelle route | | [La seconde interface est masquée, l'erreur est affichée](apres-redirection-forcee.png) |

Le modèle de recette est simulé. Le serveur Shape, le catalogue, les trois variantes, les actions de la télécommande, le comparateur et le navigateur sont réels. La capture « avant choix » utilise l'ancien traitement des erreurs HTTP, après isolation initiale de l'aperçu. Les captures n'exposent aucune donnée de la session distante.

## Rejouer

```sh
A2UI_BASE_PATH=/shape/ npm run build
node essais/atelier/comparaison-apercu.mjs
npm test
```

La recette de navigateur utilise le port 5188 pour le modèle simulé, le port 15533 pour Shape et son suivant pour le proxy. `PORT_ESSAI` permet de choisir les deux derniers ports. Elle utilise agent-browser selon les consignes du dépôt.

Résultats constatés :
- L'ancienne révision échoue à la nouvelle recette avec deux iframes internes (`2 !== 0`). Le nouveau test HTTP échoue auparavant avec `404 !== 400`.
- La variante agrandie ne contient aucune iframe interne ; une redirection est interceptée. La tentative de choix refusée par 401 conserve exactement le contenu du projet. Après reconnexion, le même identifiant de lot est retrouvé et les composants de la page appliquée correspondent exactement à B. La comparaison se ferme.
- La construction avec le préfixe `/shape/`, les types et les 158 tests produit passent (0 échec). Les adresses incomplètes sont refusées à la racine et sous un préfixe, avec et sans slash final.
- Relecture indépendante du correctif par Gemini 4 Neon High : aucun risque bloquant identifié. La cause HTTP exacte dans le navigateur distant reste à confirmer ; les défaillances reproduites sont prises en charge.

## Comparaison expirée et retour depuis le canevas, 19 décembre 2026

Le [test de reprise](../atelier/comparaison-reprise.mjs) charge une référence de comparaison absente du serveur, puis recharge le navigateur sous `/shape/`. En version `df9bdf5`, [la fenêtre bloquait la page](expiration-avant.png). La version de ce dossier [affiche la page et un avis temporaire](expiration-apres.png). Les variantes expirées ne sont pas recréées automatiquement.

Une panne 503 suivie d’une réponse 401 conserve le lot. Après reprise, [les trois variantes](reprise.png) restent accessibles en revenant du canevas et le choix B modifie la maquette. Les réponses du modèle sont simulées, le rendu et la sélection sont exécutés dans Chrome. Voir les [résultats](../accueil/verification.txt).
