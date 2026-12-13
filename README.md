# A2D — Agent to Design

**Build a clickable app from Claude Code or Codex via MCP.** Describe the screens and how they connect. A2D opens the prototype and its remote side by side. Keep editing from the same agent or switch to the remote for selection, voice and visual references.

## Paste this once to install

In a local Claude Code or Codex session with terminal access, paste this sentence.

> Set up A2D from https://github.com/bacoco/A2D using docs/lancement.md, reuse an existing checkout or clone it, install dependencies and the browser, run `npm run atelier`, register http://127.0.0.1:5310/mcp as `a2d` in your own MCP client if absent, and verify the connection by calling `lire_projet`.

You need a desktop, Git, Node.js 24 and npm. Approve local installation or MCP prompts if asked. If your client needs a restart to see the server, reopen the chat and ask it to call `lire_projet` before continuing.

## Paste this into Claude Code

With the A2D MCP server connected, paste this in the Claude Code terminal chat. The same request works as a brief for Codex.

```text
Use A2D MCP to build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start. Read lire_projet, preserve the current pages and links, then call valider_plan with one studio tool per page (artwork, type, color, export). Check the links with lire_parcours and use piloter_page to open the first page in Run mode.
```

## Exact prompt from the video

```text
Build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start.
```

**Exact terminal command at 0:05.** Run it from the A2D checkout with Claude Code signed in. Use a fresh port if 5881 already has a project.

```sh
A2UI_PORT=5881 npm run -s claude -- "Build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start."
```

[![From a Claude Code command to four connected screens, a downloadable poster and a live edit](docs/media/a2d.webp)](https://github.com/bacoco/A2D/raw/main/docs/media/a2d.mp4)

[Watch with sound · 78 seconds](https://github.com/bacoco/A2D/raw/main/docs/media/a2d.mp4) · [See the generated plan](examples/forma.json) · [Manual setup](#start-a-session)

<details>
<summary>Full prompt sent to Claude Code, including A2D’s MCP instructions</summary>

The [launcher](agent-cli.mjs) adds the tool names and template options before your brief. Here is the full message from the recorded run.

```text
Use only the A2D MCP tools. Build this interactive UI now in the empty project.
Read lire_projet, then call valider_plan once with its revision and the full pages and liens.
Each page has id (ASCII letters and underscores), nom, rubrique, description, sections [{titre,texte}], boutons (label strings) and optional visuels (keys from the catalog below).
For a print or poster maker only, use the built-in poster tools: on each page set studio to artwork (painting picker), type (headline and subtitle inputs), color (ink and paper choices) or export (PNG download). Use the same short brand as rubrique throughout. Omit sections and visuels for these tools. Use a short title, one short instruction and up to two navigation buttons, next first. The download control is built in.
For every button add a link {source:page id,element:action_0 for the first button, action_1 for the second etc.,destination:target page id}. Put the home page first. Use English unless requested otherwise.
Check lire_parcours. The launcher handles the windows. Reply in one short line.
Available artwork keys: {"wave":["Katsushika Hokusai","Under the Wave off Kanagawa","ca. 1830–32"],"wheat":["Vincent van Gogh","Wheat Field with Cypresses","1889"]}
Build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start.
```

</details>

## One command from the terminal

Use the [Claude Code command above](#exact-prompt-from-the-video) or run the Codex version below from the checkout after installing dependencies and the browser. Sign in to your chosen CLI first. These commands connect A2D for a single run without a separate model key or permanent MCP registration.

```sh
A2UI_PORT=5882 npm run -s codex -- "Build Forma, a poster maker. Link four steps: pick artwork, edit type, choose colors, export PNG. Link back to the start."
```

Choose an unused port for each new project. The launcher refuses to generate over existing pages. It checks that every page is reachable and each button has a destination before opening both windows. Connect your client to the printed MCP URL for further changes.

| In the film | What happens |
| --- | --- |
| 0:05 | Claude Code receives the brief. The terminal prints the four pages and seven links. |
| 0:18 | The preview opens beside the remote. Pages lists the screens and interactions. |
| 0:24 | Choose Van Gogh, type “Golden hour”, select Midnight and download the poster. |
| 0:44 | Switch to Edit and select the heading in the prototype. |
| 0:52 | In a separate gallery project, send two reference images to a vision model and check which button changes. |
| 1:07 | See the actual PNG downloaded from Forma. |

The film uses a condensed terminal transcript, a browser replay of [Claude’s plan](examples/forma.json) and animated pointer cues. The agent chose the layout tools, labels and routes. The example template supplies the painting picker, type controls, palettes and PNG exporter. The poster draft stays in the preview tab. Other applications can use full component trees. A2D builds interactive front ends. Operations such as processing payments need a backend.

![Forma’s live palette preview](docs/media/forma.png)

## Start a session

Use Node.js 24, npm and a desktop session. In the project directory, run

```sh
npm ci --ignore-scripts
npm run preparer
npm run atelier
```

The launcher opens the [local preview](http://127.0.0.1:5310/?editeur&duo&surface=maquette) and [remote](http://127.0.0.1:5310/?voix&duo&surface=maquette). The preview contains the prototype. The remote holds the tools. Keep this unauthenticated server on loopback.

## Connect an agent

Register the running A2D server in your preferred client. Choose one of the following commands.

**[Codex CLI](https://developers.openai.com/codex/mcp/)**

```sh
codex mcp add a2d --url http://127.0.0.1:5310/mcp
```

**[Claude Code](https://code.claude.com/docs/en/mcp)**

```sh
claude mcp add --transport http a2d http://127.0.0.1:5310/mcp
```

For another local client, use Streamable HTTP at `http://127.0.0.1:5310/mcp`. The client must be able to reach that address. The live result appears in the A2D preview. Clients that display MCP image results can also request a PNG with `capturer`.

## Generate from one brief

The earlier Art in Motion gallery used this separate brief.

**Automatic creation.** Paste or dictate this in your connected agent's chat.

> Use A2D MCP. Create a four-page art guide in English. Home is called Art in Motion and shows the Great Wave. Link to The Great Wave by Hokusai and Wheat Field with Cypresses by Van Gogh. Show each artwork on its page with two short observations. Link both to Compare with both images, then back home. Preserve existing pages and links. Open Home in Run mode and check the destinations.

An agent can use `lister_composants` and `decrire_composant` to design each screen itself. It reads `lire_projet`, submits the four component trees and complete link list together with `valider_plan`, then calls `piloter_page` with the home ID and `mode: "Utiliser"`. Inspect `lire_parcours` and try the buttons in the preview. This route needs no model key on the A2D server. [Runnable example with custom component trees](examples/review.mjs).

**Ask A2D's own model.** With a [configured model](docs/technique.md#model-configuration), run this from a second terminal in the checkout while the workspace is open.

```sh
node examples/from-prompt.mjs "Create a four-page art guide in English. Home is called Art in Motion and shows the Great Wave. Link to The Great Wave by Hokusai and Wheat Field with Cypresses by Van Gogh. Show each artwork on its page with two short observations. Link both to Compare with both images, then back home."
```

This [MCP client](examples/from-prompt.mjs) asks `preparer_plan` for titles, text, buttons and destinations, applies the new flow automatically, opens its first page and prints the project’s pages and links. It adds pages alongside the starter or existing project. It stops on conflicting IDs. Model output can vary.

**Review first.** Send the brief in the remote's Chat tab or ask your agent to show the draft with `commander_telecommande`, action `afficher_plan`. Review the text and destinations in Pages, then choose **Apply plan**. The default UI is French. The demo uses the [English Chat and Pages preview](http://127.0.0.1:5310/?voix&duo&surface=maquette&lang=en). Some controls and model replies may still appear in French.

[View the saved model plan](examples/gallery.json) · [See the route map](docs/media/map.png) · [Inspect the Pages tab](docs/media/pages.png)

## Use reference images

**Exact prompt from the second demo at 0:52**

> Style only The Great Wave button. Use the color and shape from Image 1 and the raised shadow from Image 2. Keep the rest unchanged.

In **Chat → + Add → Reference images**, select both files below. Open a thumbnail to inspect it. Each number stays with its image if you remove another file. Type the instruction and press Enter.

[Image 1 · Color and shape](docs/media/shape.png) · [Image 2 · Raised shadow](docs/media/depth.png)

<details>
<summary>Compare the gallery button before and after the edit</summary>


| Before sending | After the visual edit |
| --- | --- |
| ![Two rectangular buttons](docs/media/before.png) | ![The first button is rounded and raised](docs/media/after.png) |

In the recorded run, the vision model chose terracotta, a 24 px radius and a 4 px shadow. The second button stayed blue. Clicking the first still opened [The Great Wave](docs/media/clicked.png). [Inspect the attachments](docs/media/attached.png) or [read the outgoing message](docs/media/ask.png).

</details>

The remote sends the actual images with their numbers to the configured vision model. Choose up to four PNG, JPEG or WebP files, each up to 5 MiB. Use **History** to reopen them before reloading. Reattach files for later turns. Check [model settings and data handling](docs/technique.md#image-attachments) before sending sensitive material.

## How page design works

The planning model chooses sections, artwork and links. The template renders editable components and adapts the layout to the viewport. The gallery uses two built-in public-domain works from The Met, [Hokusai’s Great Wave](https://www.metmuseum.org/art/collection/search/45434) and [Van Gogh’s Wheat Field with Cypresses](https://www.metmuseum.org/art/collection/search/436535). Chat references guide the model separately from those page assets.

A2D does not load Impeccable or Taste Skill at runtime. To use a design skill installed in your agent, ask the agent to apply it when composing component trees, inspect the rendered page with `capturer` and refine the result.

## Work from the remote

- **Chat** — Hold the microphone and release to send, or type and press Enter. Shift+Enter adds a line. Follow-up questions keep the topic across voice and text. Start a new topic with **Nouvelle demande**. Use **+** for image references and the component sheet. Built-in chat accepts Albert or an OpenAI-compatible endpoint. Set `A2UI_VISION=0` for text-only models. Voice transcription requires Albert and local microphone permission.
- **Édition** — Select an element, Shift-click several, annotate, move or resize them. Use numbered markers to identify targets. Under **Au clic**, link a button to an existing page, create a destination, open a URL or go back.
- **Pages** — Use **+** for a blank page. Import a PRD, review suggested destinations for unlinked buttons, or open **Voir la carte** to connect actions visually. Duplicate a variant to compare screens and copy selected elements. Reset a page, archive a project or restore the example from **Réinitialiser et restaurer**.
- **Style** — Try 42 bundled tweakcn presets, switch light and dark appearances, or scope a change to a page or element. Restore the template colors without losing content or navigation.
- **Bottom bar** — Undo, redo, switch to Run with the play icon, or use the microphone from any tab. A plan can be undone as a group while its history is intact.

## Build your own integration

Use `etat_telecommande` and `commander_telecommande` with the remote’s original `surfaceId` (normally `maquette`). Use the active page ID for page edits. Read the current revision before writing. **A plan replaces the link list**, so include every existing link you want to keep. The remote requires a local user gesture for microphone access.

[Setup and troubleshooting](docs/lancement.md) · [MCP tools and model settings](docs/technique.md) · [Theme sources](packages/themes/README.md)

## Default example template

A2D ships with [DSFR as its default example](catalogues/dsfr/README.md). It supplies the component catalog and sample workflow and is currently the only template wired into the launcher. Its branding and usage restrictions apply to that example.

## License

A2D is available under the [Etalab Open Licence 2.0](LICENSE.md). Third-party code and assets retain their own licenses.
