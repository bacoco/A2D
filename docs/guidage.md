# Guide de parcours dans Shape

En mode Utiliser, sur la maquette, ouvrez **Guide**. Saisissez une question sur votre destination ou utilisez **Dicter la question** pour enregistrer jusqu’à dix secondes de voix. Relisez le texte transcrit puis choisissez **Montrer**. Le contrôle correspondant est signalé à l’écran. Cliquez vous-même pour continuer le parcours. Si la question est ambiguë, le guide affiche les commandes liées à la page et vous invite à choisir. Une cible absente, cachée ou devenue inaccessible produit un message.

Shape utilise le graphe existant des liens de la page. Une correspondance exacte est déterministe. Pour une question ouverte, le modèle de chat configuré peut choisir uniquement un identifiant présent dans la liste de commandes, avec un délai de dix secondes. La transcription utilise le service audio de l'installation. Le mode Guide appelle des fonctions de lecture et ne déclenche aucun clic ni aucune édition. Les paramètres des services sont décrits dans [la configuration `.env`](../.env.example).

## Vérification du 18 décembre 2026

Sur Ink Club, Chromium a vérifié trois repères (Choose a session, Confirm booking, Back to Ink Club) et le parcours déclenché par les clics de l'utilisateur. La question orale a été enregistrée par MediaRecorder avec un fichier audio synthétique, puis transcrite par un service simulé. Le modèle de choix était simulé. Le test vérifie l'absence de mutation du graphe, du thème et des données, l'absence de repère sur la télécommande, une prise micro unique avec piste arrêtée, une cible cachée et un identifiant inconnu. Le redimensionnement à 600 px conserve le repère.

La contre-expertise Opus 5.5 a identifié cinq problèmes, corrigés avant la recette finale : concurrence de l’ouverture du microphone, mauvais message après le clic attendu, réponse tardive lors d'un changement de page, visibilité du contrôle et délai maximal du modèle. La recette unitaire couvre aussi une réponse hors liste et une navigation concurrente.

Rejouer avec `npm run build`, `node essais/atelier/guidage.mjs` et `npm test`. [Captures et sorties](../essais/guidage). Le mode Guide natif reprend le principe de Freefall. L'essai avec une vraie voix et un vrai modèle sur Mac Studio ainsi que l'évaluation auprès d'un utilisateur restent à réaliser ([#7](https://github.com/bacoco/Shape/issues/7)).
