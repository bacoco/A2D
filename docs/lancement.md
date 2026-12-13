# Lancement par Claude Code

À partir du dépôt public https://github.com/bacoco/A2DSFR, utiliser le clone local de ce dépôt s’il existe dans le dossier courant ou son sous-dossier A2DSFR. Sinon, exécuter `git clone https://github.com/bacoco/A2DSFR.git` dans le dossier de travail. Ne jamais écraser un dossier existant.

## Préparer le poste et ouvrir les fenêtres

1. Vérifier la présence d’une session graphique, de Git, de Node.js 24 et de npm. Installer ce qui manque avec les outils du poste, dans l’espace utilisateur. Préserver les versions déjà utilisées par les autres projets. Si Git manque, le préparer avant le clonage. Si le système demande des droits supplémentaires, préciser la dépendance concernée.
2. À la racine du clone, exécuter `npm install --ignore-scripts --save-exact` au premier lancement et après un changement de dépendances. Garder les dépendances de développement. Le dépôt fournit sa propre commande agent-browser.
3. Exécuter `npm run preparer` au premier lancement ou si le navigateur manque. Cette commande télécharge le navigateur compatible. Sous Linux, si des bibliothèques système manquent, vérifier les droits avant de lancer `npm run preparer -- --with-deps`. Utiliser uniquement la commande agent-browser du dépôt pour les essais dans le navigateur.
4. Lancer `npm run atelier`. Le lanceur construit l’interface et démarre le serveur local si nécessaire. Il ouvre la maquette en mode application et sa télécommande dans une seconde fenêtre. Vérifier les deux messages d’ouverture, puis la connexion avec `npm run piloter -- etat_telecommande`. Une nouvelle session affiche le mode maintien. La relance conserve la maquette et rouvre la fenêtre manquante. Une ancienne fenêtre avec barre d’adresse garde son apparence jusqu’à la fermeture de sa session. Préserver toute prise en cours.

Le port par défaut est 5310. Si un autre service occupe ce port, préserver ce service et choisir un port libre dans A2UI_PORT pour toutes les commandes de cette discussion. Vérifier les adresses et la connexion de la télécommande. Le serveur lit ALBERT_API_KEY au démarrage. Ne jamais chercher ni afficher cette clé. Sans accès à Albert, la maquette et le pilotage par Claude restent disponibles. La transcription nécessite Albert. Le chat et l’interprétation peuvent utiliser [un autre modèle compatible OpenAI](technique.md#choisir-le-modèle).

## Continuer depuis la même discussion

Le client du dépôt appelle le MCP en HTTP sans configuration permanente. Afficher les outils avec `npm run piloter`. Pour chaque demande, utiliser `npm run piloter -- nom_outil 'arguments_JSON'`. La surface par défaut est maquette.

- Lire les annotations avec `npm run piloter -- lire_contexte`, puis lire chaque cible avec `npm run piloter -- lire_surface '{"id":"titre"}'`.
- Pour une retouche demandée, appeler par exemple `npm run piloter -- retoucher '{"id":"titre","proprietes":{"texte":"Suivi de ma demande"}}'`. Relire la cible après modification.
- Pour afficher le chat, utiliser `npm run piloter -- commander_telecommande '{"action":"ouvrir_chat"}'`. Les autres actions sont fermer_chat, maintien, demander_micro et abandonner. Seul le relâchement du bouton ou de la touche envoie la dictée. Vérifier avec `npm run piloter -- etat_telecommande`. Seul l’utilisateur peut ouvrir le micro localement.
- Pour une nouvelle composition, consulter le catalogue et la ressource a2ui://exemples/suivi. Donner une tâche claire à la page, soigner les espacements et garder une action principale visible. Relire le rendu et les libellés.

Un agent disposant d’un client MCP peut aussi se connecter directement à http://127.0.0.1:5310/mcp en adaptant le port. Le lanceur ne modifie aucun réglage de Claude Code.

La fermeture des fenêtres laisse le serveur actif. Les données persistent par défaut dans `.atelier/<port>`. La clé et les paramètres du serveur actif restent ceux du démarrage. Pour fermer le serveur, vérifier le PID du processus Node à l’écoute du port et son dossier avant de l’arrêter. Les autres modes de démarrage sont décrits dans le [guide technique](technique.md).
