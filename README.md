# A2D — Agent to Design

**Turn one prompt into a clickable prototype.** Describe the pages and how they connect in Codex, Claude Code or another MCP client. Use the A2D remote to refine the result by voice, text or visual reference while the prototype stays open.

[![A2D builds an art guide, connects four pages and styles a button from two reference images](docs/media/a2d.webp)](https://github.com/bacoco/A2D/raw/main/docs/media/a2d.mp4)

[Download the film with sound · 1 min 18 sec · 3.26 MB](https://github.com/bacoco/A2D/raw/main/docs/media/a2d.mp4) · [Connect an agent](#connect-an-agent) · [Try the same prompt](#generate-from-one-brief)

## One guide, two ways to explore it

| Time | What to watch for |
| --- | --- |
| 0:06 | A single MCP brief asks for an art guide with a shared comparison page. |
| 0:14 | The remote shows the proposed pages, button labels and destinations. Review them and click **Apply plan**. |
| 0:24 | The map reveals all **four pages and seven links**. Follow The Great Wave, return home and try Wheat Field. Both routes reach Compare. |
| 0:44 | In Chat, attach two images. Ask the vision model to combine the shape of one button with the shadow of another. |
| 1:02 | Compare the buttons before and after the edit. The restyled button still opens the artwork. |

The film uses real app captures, an abridged brief and animated click cues. We replayed the [saved model output](examples/gallery.json) in an empty workspace to film the review step. Processing time is shortened.

A2D builds interactive front-end prototypes. A checkout button can lead to a confirmation screen. Processing payments and storing orders require a separate backend.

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

In **Chat → + Add → Reference images**, select both files below. Open a thumbnail to inspect it. Each number stays with its image if you remove another file. Type the instruction and press Enter.

| Image 1 · Color and shape | Image 2 · Raised shadow |
| --- | --- |
| ![Terracotta pill](docs/media/shape.png) | ![Blue raised button](docs/media/depth.png) |

> Style only The Great Wave button. Use the color and shape from Image 1 and the raised shadow from Image 2. Keep the rest unchanged.

| Before sending | After the visual edit |
| --- | --- |
| ![Two rectangular buttons](docs/media/before.png) | ![The first button is rounded and raised](docs/media/after.png) |

In the recorded run, the vision model chose terracotta, a 24 px radius and a 4 px shadow. The second button stayed blue. Clicking the first still opened [The Great Wave](docs/media/clicked.png). [Inspect the attachments](docs/media/attached.png) or [read the outgoing message](docs/media/ask.png).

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
