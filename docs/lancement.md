# Launch A2D and connect an agent

## Prepare the workspace

Use an existing checkout of [bacoco/A2D](https://github.com/bacoco/A2D), including one stored under its previous directory name. If needed, run `git clone https://github.com/bacoco/A2D.git` and enter the new directory. Preserve existing work.

Use a graphical desktop session, Git, Node.js 24 and npm. Keep development dependencies installed. On a fresh checkout, run

```sh
npm ci --ignore-scripts
npm run preparer
```

The second command downloads the browser used by the bundled agent-browser CLI. On Linux, installing missing system libraries with `npm run preparer -- --with-deps` may require elevated privileges.

## Open the preview and remote

Run `npm run atelier`. The launcher builds the client and starts the server when needed. It opens the preview in app mode and the remote in a separate window. Allow pop-ups if prompted.

Check both window URLs in the launch output and run `npm run piloter -- etat_telecommande`. Look for `connectee: true`, the active page and the current tab. The default port is 5310. If another application uses it, choose a free port and set `A2UI_PORT` to that value for both the launcher and the controller.

The server reads credentials at startup. Keep keys out of prompts, source files and logs. See [model configuration](technique.md#model-configuration) for chat and transcription.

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
