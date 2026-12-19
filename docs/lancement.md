# Launch Shape and connect an agent

## Prepare the workspace

Use an existing checkout of [bacoco/Shape](https://github.com/bacoco/Shape), including one stored under its previous directory name. If needed, run `git clone https://github.com/bacoco/Shape.git` and enter the new directory. Preserve existing work.

Use a graphical desktop session, Git, Node.js 24 and npm. Keep development dependencies installed. On a fresh checkout, run

```sh
npm ci --ignore-scripts
npm run preparer
cp .env.example .env
```

The second command downloads the browser used by the bundled agent-browser CLI. On Linux, installing missing system libraries with `npm run preparer -- --with-deps` may require elevated privileges.

Edit the local `.env` with the endpoints, model names and keys of your installation. Shape loads it when building, starting the server or using the desktop launcher. Variables already set by the shell or service take precedence. The same checkout can use a model server on IAGEN, Sparky or another host. Keep `.env` private.

## Start with an empty project

The film uses a connected Claude Code session and an empty local server. To reproduce that setup after installing dependencies, choose an unused port with no existing project directory. For example, from the checkout on macOS or Linux, run

```sh
npm run build
A2UI_PORT=5943 npm start
```

Leave this server running. Follow [Connect an agent](#connect-an-agent) with `http://127.0.0.1:5943/mcp` as the endpoint. Use a distinct registration name if you already have Shape connected elsewhere. Check that `lire_projet` returns no pages before sending the [recorded prompt](../README.md#exact-prompt-from-the-video). If it has pages, choose a fresh port to keep that project intact.

When the agent has created the project, check `lire_projet` for the start page ID. Open the [preview](http://127.0.0.1:5943/?editeur&duo&surface=home&lang=en) and [remote](http://127.0.0.1:5943/?voix&duo&surface=home&lang=en) side by side. These example URLs use the recorded ID `home`. Change the port and ID if yours differ. The recording used a browser driver to open the two views. The MCP tool `piloter_page` sets the active page and mode in the project.

To reproduce the exact structure without a new generation, use the [Ink Club export](../examples/ink-club.json) as the arguments to `valider_plan` on an empty revision-zero project. Call `piloter_page` with `{"active":"home","mode":"Utiliser"}` and check the six destinations with `lire_parcours`. Apply [the film’s theme](../examples/ink-club-theme.json) with `modifier_theme`. The remote’s voice and vision features require [model configuration](technique.md#model-configuration).

## Optional terminal launcher

The launcher can start an agent and open both windows for you. It adds its own planning instructions and uses a smaller set of generation tools. From the checkout, choose one of the following commands with a fresh project port and the corresponding CLI signed in.

```sh
A2UI_PORT=5881 npm run -s claude -- "Build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start."
A2UI_PORT=5882 npm run -s codex -- "Build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start."
```

Normal agent usage and charges apply. The selected port identifies the local project directory under `.atelier/`. The launcher refuses to overwrite a populated project. [See how the launcher validates navigation](technique.md#agent-generation).

For ongoing control from a chat, start the workspace below, then follow [Connect an agent](#connect-an-agent). Check your client's existing registrations first. If you already have a Shape endpoint on a different port, use the same port for both the launcher and the client. Verify with `lire_projet` and compare the page names with the remote.

## Open the preview and remote

Run `npm run atelier`. The launcher builds the client and starts the server when needed. It opens the preview in app mode and the remote in a separate window. Allow pop-ups if prompted.

Check both window URLs in the launch output and run `npm run piloter -- etat_telecommande`. Look for `connectee: true`, the active page and the current tab. The default port is 5310. If another application uses it, choose a free port and set `A2UI_PORT` to that value for both the launcher and the controller.

The server reads credentials at startup. Keep keys out of prompts, source files and logs. See [model configuration](technique.md#model-configuration) for chat and transcription.

## Connect an agent

Utiliser le [guide MCP](mcp.md) pour découvrir les commandes disponibles sur cette instance. Après connexion, vérifier `tools/list` sur le serveur de l’atelier.

Pour une installation avec Claude Code, préparer l’atelier, ouvrir [la maquette et la télécommande](#open-the-preview-and-remote), puis vérifier les connexions MCP existantes. Réutiliser la connexion de Shape si elle pointe déjà vers cet atelier. Sinon, utiliser la commande du client choisi en adaptant le port à celui de l’atelier. Garder le serveur local sur l’adresse de boucle locale.

**[Claude Code](https://code.claude.com/docs/en/mcp)**

```sh
claude mcp add --transport http shape http://127.0.0.1:5310/mcp
```

**[Codex CLI](https://developers.openai.com/codex/mcp/)**

```sh
codex mcp add shape --url http://127.0.0.1:5310/mcp
```

Pour un autre client, utiliser le transport Streamable HTTP à la même adresse. Vérifier la connexion depuis le client avec `lire_projet` et comparer les pages avec celles de la télécommande. Si nécessaire, rouvrir la session pour que le client détecte le serveur.

## Use MCP from the same conversation

Connect an MCP client to `http://127.0.0.1:5310/mcp`, adjusting the port if necessary. The bundled CLI uses that endpoint without changing the agent's permanent configuration.

```sh
npm run piloter
npm run piloter -- etat_telecommande
npm run piloter -- lire_projet
npm run piloter -- lire_contexte '{"surfaceId":"maquette"}'
npm run piloter -- lire_surface '{"surfaceId":"maquette","id":"titre"}'
```

The example starts on `maquette`. Use the active page ID from the remote for content edits. Inspect the selection and current component IDs before issuing a change. For instance, if the selected heading is `titre`, change its text and read it back.

```sh
npm run piloter -- retoucher '{"surfaceId":"maquette","id":"titre","proprietes":{"texte":"Application status"}}'
npm run piloter -- lire_surface '{"surfaceId":"maquette","id":"titre"}'
```

Check the rendered result too. To open the Style tab, run `npm run piloter -- commander_telecommande '{"action":"Style"}'`. For a new composition, inspect the catalog and the `a2ui://exemples/suivi` resource first.

## Resume a session

Closing the windows leaves the server running. Repeating `npm run atelier` on the same port reuses a compatible server and reopens missing windows. Preserve active recordings. A window that already has an address bar keeps its original appearance.

The default data directory is `.atelier/<port>`. A running server keeps the model and credentials it started with. To stop it, identify the listening Node process and verify its working directory before terminating it. See [other launch modes](technique.md#launch-modes).

## Deploy on a shared server

`npm run atelier` needs a desktop: it opens the windows itself. On a server, build once and run the server alone.

```sh
npm ci --ignore-scripts
npm run preparer -- --with-deps   # headless browser for page captures; system libraries may need sudo
npm run build
A2UI_PORT=5310 A2UI_DOSSIER=/srv/shape/data npm start
```

Set the model variables in `.env` or the service environment. Use [the configuration template](../.env.example) for the chat, voice and image connections, the deployment URL and the optional export destination. For a transcription server returning timed segments as `verbose_json`, set `A2UI_TRANSCRIPTION_FORMAT=verbose_json`. The default is `diarized_json` for Albert. See [model configuration](technique.md#model-configuration).

Know these constraints before exposing it.

- The server listens on 127.0.0.1 only and has no authentication. Put a reverse proxy with authentication in front of it.
- Serve it over HTTPS. Browsers allow the microphone only in a secure context.
- Set `A2UI_PUBLIC_ORIGIN` to the exact HTTPS origin, without a trailing slash or path. With this setting, the MCP tool `ajouter_image` accepts local files only inside the project’s `images/` directory. The proxy must authenticate every route, preserve the browser’s Origin and forward the upstream Host (`127.0.0.1:5310` here). The origin check alone does not authenticate users.
- `/flux`, `/theme` and `/telecommande` are server-sent event streams. Disable proxy buffering for them and allow long read timeouts.
- Pour le chemin `/llm` sous le préfixe de montage, prévoir un délai de lecture long, par exemple `proxy_read_timeout 3600s` avec nginx. Une mise en forme peut inclure trois appels au modèle (dix minutes maximum par appel), des images et des captures. Les 60 secondes par défaut sont insuffisantes.
- One server holds one project, shared by everyone who opens it. Use one port and one data directory per team or per test.
- Open the preview (`/?editeur&duo&surface=maquette`) and the remote (`/?voix&duo&surface=maquette`) as two tabs or windows of the same browser. They talk to each other through a `BroadcastChannel`.

To move an existing project, stop both servers and copy the data directory (`atelier.json`, `reglages.json`, `images/`) into the new `A2UI_DOSSIER`. It contains no keys.

### Publier sous un chemin

Par défaut, Shape fonctionne à la racine. Pour le publier sous `/forme/`, utiliser le même chemin à la construction et au démarrage. Il commence et finit par une barre oblique. Relancer la construction si ce chemin change.

```sh
export A2UI_BASE_PATH=/forme/
npm run build
A2UI_PUBLIC_ORIGIN=https://exemple.fr A2UI_PORT=5310 A2UI_DOSSIER=/srv/shape/data npm start
```

Le proxy transmet le chemin complet sans réécriture, y compris pour `/forme/mcp` et les flux. Rediriger `/forme` vers `/forme/`. Avec `A2UI_PUBLIC_ORIGIN` et le chat activés, ouvrir `/forme/` pour voir la maquette et la télécommande côte à côte. Dans une fenêtre étroite, les deux onglets permettent de passer de l’une à l’autre. L’ancien atelier reste accessible par `/forme/?atelier`. Pour deux fenêtres indépendantes, ouvrir `/forme/?editeur&duo&surface=maquette` et `/forme/?voix&duo&surface=maquette` dans le même navigateur. Pour le pilotage local, définir aussi `A2UI_BASE_PATH` avant `npm run piloter`. La sonde locale `POST /outil` reste accessible sans en-tête Origin ni X-Forwarded-For. Ne publier que le chemin configuré.

La compilation prépare aussi les versions Brotli et gzip des scripts et styles. Déployer tout le dossier `dist` et conserver l’en-tête `Accept-Encoding` dans le proxy pour en bénéficier. Le navigateur peut réutiliser les fichiers dont le nom contient une empreinte, y compris entre les deux volets. La page HTML est relue à chaque ouverture.

**Nouveau projet** ouvre la création depuis l’accueil ou le chat de la télécommande. Le nom est facultatif. Confirmez l’archivage du projet en cours puis décrivez les pages dans le chat. **Aide** rassemble les vidéos et la documentation.

**Mes projets** ouvre la liste des projets à l’adresse `#projets`. Cliquez sur la ligne du projet ou sur le nombre d’esquisses pour ouvrir la [vue libre des maquettes](canevas.md). L’adresse `?canevas` reste disponible. Dans la télécommande, **Pages** ouvre le canevas. Activez **Liens**. Tirez le rond de chaque bouton vers sa page d’arrivée. Le [chat et le MCP](canevas.md#pour-les-agents-mcp) peuvent aussi modifier les liens. **Pages → Accueil de Shape** ramène à l’accueil.

Dans la vue côte à côte, **Détacher** fait flotter la télécommande au-dessus de la maquette. Déplacer son bandeau à la souris ou avec les flèches du clavier. **Réduire** libère la place pendant le dessin. **Ancrer** remet la télécommande dans son panneau sans interrompre la prise de son. Ces commandes restent disponibles en **Plein écran**.

**Deux fenêtres** ouvre les vues séparément. Si le navigateur bloque la deuxième ouverture, cliquer sur **Ouvrir la maquette** dans l’onglet initial. **Réunir ici** referme les fenêtres et recharge les deux vues. Terminer la prise et envoyer les brouillons avant de changer de fenêtre.

Faire glisser la séparation verticale pour ajuster la largeur des deux panneaux. Le navigateur mémorise ce réglage. Au clavier, utiliser les flèches gauche et droite sur la séparation. Un double-clic ou la touche Entrée rétablit la largeur initiale.

**Nouvelle esquisse** crée une page distincte en conservant le cadre du site. **Reprendre le dessin** réaffiche les traits de l’esquisse ouverte et active le crayon. Dans la vue de dessin, **Réinitialiser l’esquisse** demande confirmation avant d’effacer les traits de la version courante et les commentaires qui leur sont liés. La prise de son en cours est abandonnée. Les autres pages et les dessins des versions précédentes sont conservés.

## Import a visual identity

**Style → Importer un design** uses a local Chromium browser with its sandbox enabled. Set `CHROME_PATH` to an installed Chrome or Chromium executable if automatic discovery fails. PDF input on Linux also needs `pdftoppm` from poppler-utils and `prlimit` from util-linux. Limit uploads to one PDF (first four pages) or four PNG, JPEG or WebP images, up to 5 MiB each. Configure the authenticated proxy to accept the corresponding base64 JSON request if required.

Only public HTTPS pages on the default port over IPv4 can be measured. No login, page scripts or third-party assets are used. Prefer screenshots for dynamic sites. Imported images are sent to the configured vision model for interpretation. Without vision, the editor offers local measurements and estimates. Using a validated imported identity for visual generation requires a vision model. Back up the entire project including `images/chartes`. Everyone sharing the server can see the same project.
