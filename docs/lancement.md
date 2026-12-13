# Lancement par Claude Code

À partir du dépôt public https://github.com/bacoco/A2DSFR, utiliser le clone local de ce dépôt s’il existe dans le dossier courant ou son sous-dossier A2DSFR. Sinon, exécuter `git clone https://github.com/bacoco/A2DSFR.git` dans le dossier de travail. Ne jamais écraser un dossier existant.

Depuis la racine du clone, avec Node 22.16, npm et agent-browser installé avec Chromium dans une session graphique, lancer `npm run atelier`. Cette commande installe les dépendances manquantes avec `npm install --ignore-scripts --save-exact`, construit la page, démarre le serveur en arrière-plan et vérifie la présence des commandes de la maquette et la connexion de la télécommande. La première ouverture crée la surface maquette. La relance garde la page existante. S’il manque une dépendance système, le signaler. Utiliser uniquement agent-browser pour les vérifications dans le navigateur.

Le port par défaut est 5310. Si un autre service occupe ce port, préserver ce service et choisir un port libre dans A2UI_PORT pour toutes les commandes de cette discussion. Vérifier les adresses et la connexion de la télécommande. Le serveur lit ALBERT_API_KEY au démarrage. Ne jamais chercher ni afficher cette clé. Sans accès à Albert, la maquette et le pilotage par Claude restent disponibles. La transcription et les réponses du chat nécessitent Albert.

## Continuer depuis la même discussion

Le client du dépôt appelle le MCP en HTTP sans configuration permanente. Afficher les outils avec `npm run piloter`. Pour chaque demande, utiliser `npm run piloter -- nom_outil 'arguments_JSON'`. La surface par défaut est maquette.

- Lire les annotations avec `npm run piloter -- lire_contexte`, puis lire chaque cible avec `npm run piloter -- lire_surface '{"id":"titre"}'`.
- Pour une retouche demandée, appeler par exemple `npm run piloter -- retoucher '{"id":"titre","proprietes":{"texte":"Suivi de ma demande"}}'`. Relire la cible après modification.
- Pour afficher le chat, utiliser `npm run piloter -- commander_telecommande '{"action":"ouvrir_chat"}'`. Les autres actions sont fermer_chat, maintien, continu, demander_micro, pause, reprendre, envoyer et abandonner. Vérifier avec `npm run piloter -- etat_telecommande`. Seul l’utilisateur peut ouvrir le micro localement.
- Pour une nouvelle composition, consulter le catalogue et la ressource a2ui://exemples/suivi. Donner une tâche claire à la page, soigner les espacements et garder une action principale visible. Relire le rendu et les libellés.

Un agent disposant d’un client MCP peut aussi se connecter directement à http://127.0.0.1:5310/mcp en adaptant le port. Le lanceur ne modifie aucun réglage de Claude Code.

La fermeture des fenêtres laisse le serveur actif. Les données persistent par défaut dans `.atelier/<port>`. La clé et les paramètres du serveur actif restent ceux du démarrage. Pour fermer le serveur, vérifier le PID du processus Node à l’écoute du port et son dossier avant de l’arrêter. Les autres modes de démarrage sont décrits dans le [guide technique](technique.md).
