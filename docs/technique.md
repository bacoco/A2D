# Shape technical guide

## Architecture

An agent describes a surface as A2UI components and data. Shape validates each change against the component catalog and its composition rules. The MCP server owns surface state, versions and annotations. The React renderer listens for changes. Chat, dictation and external agents work on the same surfaces.

Le [guide MCP](mcp.md) et la [référence des outils](outils-mcp.md) décrivent les deux modes. Sur `/mcp`, l’atelier complet expose les outils du projet et délègue les commandes IA au module `packages/llm/`. L’interface appelle ce même module via `/llm` et `/conversation`. Le serveur lancé avec `--mcp` ne charge aucun modèle. Les deux modes conservent le même cœur de validation. Le client interne utilisé par le chat et l’interface via `/outil` reste distinct du point d’entrée public.

The shared implementation lives in `packages/`. The [default example template](../catalogues/dsfr/README.md) supplies component contracts, React bindings, layout constraints and sample surfaces. The browser and server entry points currently import this template directly. Adding another template requires wiring both entry points.

The project uses A2UI 1.0, including `@a2ui/web_core` for state and bindings, `@a2ui/react` for rendering and `@a2ui/agent` for agent integration. See [package.json](../package.json) and the [lockfile](../package-lock.json) for exact versions.

## Agent generation

The [Ink Club recording](../README.md#exact-prompt-from-the-video) used the Streamable HTTP MCP endpoint directly from a connected Claude Code session. Starting from revision zero, Claude read `lire_guide_design`, inspected the component schemas, created and linked four screens, set a custom theme, then captured each page and switched to Run. The [export](../examples/ink-club.json) maps the resulting `lire_surface` fields `components` and `dataModel` to `composants` and `donnees` for replay. It includes the six links from `lire_projet`. The agent selected standard catalog components. The optional Studio tools below are a separate example.

### Optional launcher

`atelier.mjs` starts the local server. In Claude or Codex mode, `agent-cli.mjs` exposes four Shape tools to the generation step. The agent reads the revision with `lire_projet`, submits the pages and complete link list with `valider_plan`, then inspects `lire_parcours`. The launcher independently checks reachability and destinations, calls `piloter_page` in Run mode and opens the remote on Pages. This graph check cannot judge visual quality or test every interaction. Register the server in your client for the broader editing toolset.

The [Forma plan](../examples/forma.json) uses the example template’s optional `studio` field. Each page selects one of `artwork`, `type`, `color` and `export`. The preview shares a draft in session storage across these pages on the same origin. The canvas exports a local PNG. Its draft is separate from the MCP project. Run `npm run build` then `PORT_ESSAI=5883 node essais/atelier/forma.mjs` to replay the saved plan in an isolated browser and compare the download with the canvas.

## Launch modes

For the two-window workspace, follow [the launch guide](lancement.md). For development, run these commands after installing dependencies and the browser.

```sh
npm test
npm run build
npm start
```

| Command | Default port | Purpose |
| --- | --- | --- |
| `npm run atelier` | 5310 | Preview and remote with a persistent server |
| `npm start` | 5187 | Integrated editor and chat |
| `npm run mcp` | 5187 | MCP server and editor only: no model, no key, no chat, dictation or plan drafts |

On port 5187, open the [workspace](http://127.0.0.1:5187/), [editor](http://127.0.0.1:5187/?editeur), [chat](http://127.0.0.1:5187/?chat), [voice controls](http://127.0.0.1:5187/?voix) or [live surfaces](http://127.0.0.1:5187/?direct). The standalone editor defaults to `ecran`. Static examples include the [component sheet](http://127.0.0.1:5187/?vue=planche), [case file](http://127.0.0.1:5187/?vue=dossier) and [preferences](http://127.0.0.1:5187/?vue=preferences).

The HTTP MCP endpoint is `/mcp`. Local clients share project state without per-user authentication. Keep the server on loopback. Persistent sessions use `.atelier/<port>`, ignored by Git. Set `A2UI_DOSSIER` to a separate directory per instance or an empty string to disable persistence.

<a id="choisir-le-modèle"></a>
## Model configuration

The default provider is [Albert](https://albert.api.etalab.gouv.fr). Chat and voice interpretation default to `gemma-4-31b-it`. By default, audio transcription uses Albert's `whisper-large-v3`, even when chat uses another provider. `A2UI_TRANSCRIPTION_BASE_URL` changes that.

Copy [`.env.example`](../.env.example) to `.env` in each checkout and set the endpoints and model names available on that installation. The existing operating system environment takes precedence over `.env`. Restart the server after changing the connection settings.

| Environment variable | Purpose |
| --- | --- |
| `ALBERT_API_KEY` | Server-side key for Albert requests |
| `A2UI_BASE_URL` | Trusted OpenAI-compatible base URL, such as `http://127.0.0.1:8000/v1`. The client appends `/chat/completions`. Use HTTPS outside loopback. |
| `A2UI_MODEL` | Required for a custom endpoint. Chat needs tool calling and voice interpretation needs JSON output. |
| `A2UI_API_KEY` | Separate credential for a custom endpoint. Optional for an unauthenticated local server. |
| `A2UI_VISION` | `auto` enables images for the default Gemma model on Albert. Use `0` for text only or `1` for another vision model. |
| `A2UI_TRANSCRIPTION_BASE_URL` | OpenAI-compatible base URL for transcription. The client appends `/audio/transcriptions`. |
| `A2UI_TRANSCRIPTION_MODEL` | Required with a custom transcription URL, such as `albert/openweight-audio` behind LiteLLM. |
| `A2UI_TRANSCRIPTION_API_KEY` | Key for a custom transcription URL. When omitted, `A2UI_API_KEY` is used only if the URL equals `A2UI_BASE_URL`. A custom server can be used without a key if it allows unauthenticated requests. |
| `A2UI_TRANSCRIPTION_FORMAT` | `diarized_json` (default, Albert) or `verbose_json` for a compatible server providing timed segments. Shape converts the segment times from seconds to milliseconds. |

The older `ALBERT_BASE_URL` and `ALBERT_MODEL` settings remain fallbacks. A custom endpoint does not receive the Albert key.

The remote's settings button (the gear) shows the chat, voice and image models in use and lets you pick another one from the connection. The list uses `mode` from LiteLLM's `/model_group/info` or `type` from `/v1/models` (Albert). The voice candidates are checked with a quarter second of silence, using the configured transcription format and French language just as an actual recording does. Successful checks are reused for ten seconds. Reopen the menu to retry after an outage. Chat candidates are checked with a tool-calling request. The choice applies to the next request and is saved in `.atelier/<port>/reglages.json`, which holds no key. Addresses and keys stay in the environment.

Images are generated through the OpenAI-compatible `/images/generations` route of the chat connection, or of `A2UI_IMAGES_BASE_URL` with `A2UI_IMAGES_API_KEY` and `A2UI_IMAGES_MODEL`. Albert offers no image model, so the role is off when chat uses Albert. The chat model gets a `generer_image` tool: the image is stored with `ajouter_image` and only its `/images/…` source returns to the model, which places it with a catalogue image component.

Each chat request lists the catalogue's components by name and usage only, about 3,500 characters. The model reads a component's properties with the MCP tool `decrire_composant` when it needs them, as an MCP client such as Claude Code does. Sending all 60 full contracts used to add about 40,000 characters to every request.

To run chat and transcription through one LiteLLM proxy that serves Albert models, set `A2UI_BASE_URL` and `A2UI_TRANSCRIPTION_BASE_URL` to the same `…/v1` URL, `A2UI_API_KEY` to the LiteLLM key, `A2UI_MODEL` and `A2UI_TRANSCRIPTION_MODEL` to its model names, and `A2UI_VISION=1` if the chat model reads images. `ALBERT_API_KEY` is then not needed.

To add an image without rebuilding, call the MCP tool `ajouter_image` with an absolute file path. It returns a `/images/…` source served at once. [Images, rôles de modèles et réglages](roles-et-images.md) describes this tool and the planned model roles and settings screen.

Vision mode renders a full-page PNG in a separate browser at 1,440 pixels wide. It excludes the desktop and remote. Local scroll position and expanded controls may differ. Chat can include a component sheet and numbered user images and send a fresh rendering after a tool call. Dictation uses the initial rendering. If capture fails, the component tree remains available. A recognized image rejection with HTTP 400, 415 or 422 can trigger one text-only retry for an optional image.

<a id="piloter-les-deux-fenêtres-avec-mcp"></a>
## Control the remote over MCP

Keep the original window ID, usually `maquette`, for `etat_telecommande` and `commander_telecommande`. Use the reported `active` ID for operations on the current page. An acknowledgment confirms receipt. Read the resulting state and inspect the preview to verify the change.

| Task | Tools and arguments |
| --- | --- |
| Switch tabs | Send `Conversation`, `Édition`, `Pages` or `Style` as the action. The first tab is labeled Chat. |
| Send text | Send `saisir` with `valeur`, then `envoyer`. Read the directive, response and error fields. |
| Attach an image | Use `joindre_image` with a base64 PNG, JPEG or WebP data URL of up to 240,000 characters. Repeat for up to four files. The browser picker allows 5 MiB per file. Use `joindre_planche` for the reference sheet or `retirer_piece` with a number as a string to remove one file. Omit the value to clear attachments. |
| Choose an input | Send `choisir_micro` with a listed device ID or an empty string for the system default. `demander_micro` requests local activation. `abandonner` cancels a take and `couper_micro` releases the input. |
| Edit a page | `piloter_page` sets the active page, mode, drawing tool, markers and selection options. Use `lire_contexte` before `enregistrer_contexte`. Use `annuler` and `retablir` for component history. |

### Voice and annotations

Activate the microphone locally if prompted. It can remain open between takes. Hold the button or use Space or Enter while it has focus. Release to send. A question keeps the selection and gestures associated with the take. Use **Nouvelle demande** to start over.

Dans l’atelier complet, le client MCP peut appeler `transcrire_prise` puis `interpreter_prise`. En mode sans modèle, le client fournit sa propre interprétation. `terminer_prise` closes a take and returns its audio. In the atelier, the remote sends `terminer_prise` and `interpreter_prise` to `POST /llm`: the LLM module transcribes and asks the model, then stores the results with the MCP tools `enregistrer_transcription` and `enregistrer_interpretation`. An external agent can instead read `lire_prise` and propose its own changes with `proposer_modifications`. For a clarification, include the question and written answer in the instruction, or start a new take with `reponseA` set to the previous take ID. Canceling a reply restores the previous take. Pass the recorded take, version and turn to `appliquer_dictee`. A pending question, superseded interpretation or stale version blocks application.

<a id="déplacer-et-redimensionner"></a>
## Move and resize

In the remote control, **Édition** › **Modifier** shows the touched element: its content fields come from the catalogue contract, and **Place et taille** moves it (**Placer l’élément à droite de…** calls `composer` with `placer`), sets its share of the row (`repartir`) and its size. **Ajouter un élément** inserts a component that the container accepts, with the smallest properties its contract allows. In the preview, a click on empty space clears the selection, and a bubble names the drop target while dragging. In the standalone editor, select **Déplacer**. Drop on a side edge to share a row, or on the top or bottom edge to stack blocks. Drop just below a block to stay in its column. **Sous la ligne, pleine largeur** moves the block below the whole row. Drag a blue handle to resize. Extending beyond a column adjusts its share of the row and redistributes the remaining space.

For MCP, pass the displayed version to `composer`. A rejected batch publishes no changes.

| Operation | Arguments |
| --- | --- |
| `placer` | `id`, `repere` and `cote` set to `gauche`, `droite`, `avant` or `apres` |
| `repartir` | Column ID and `largeur` in a 12-unit row. Zero rebalances the row. Each column needs at least one unit. |
| `retoucher` | `largeurPct` and `hauteurMin` in pixels for minimum height. Zero resets the respective setting. |

To propose a new component, use `ajouter_composant` in `proposer_modifications` with `component`, `proprietes`, a parent (default `root`) and an optional position. The server assigns an ID and checks the composition.

## Pages and interactions

[Watch the remote walkthrough](media/a2d.mp4) · [Four-page brief](../README.md#exact-prompt-from-the-video)

An external agent can build an entire prototype without asking a second model. Read the catalog with `lister_composants` and `decrire_composant`. Each new page in `valider_plan` accepts one content source.

| Source | Fields | Example |
| --- | --- | --- |
| Agent-designed tree | `id`, `nom`, `composants` with a `root` node, optional `donnees` | [Three linked custom layouts](../examples/review.mjs) |
| Simple screen | `id`, `nom`, `description`, `boutons` | [Generate a flow from a brief](../examples/from-prompt.mjs) |
| Copy | `id`, `nom`, `copie` containing an existing page ID | Duplicate a layout under a fresh ID |

Call `piloter_page` with `active` and `mode` set to `Utiliser` to show the start page. A new project, and the first launch of an empty atelier, opens on a welcome page: the Shape logo, what the tool does and three example requests. The server removes it as soon as `valider_plan` or `creer_surface` creates the first real page, even if it was edited. Links that pointed to it become `@retour`. While it is shown, every request typed or dictated in the remote prepares a plan of pages. Before publishing a dictated change, the LLM module checks it with `verifier_modifications`, which validates the operations on a copy; when the catalog refuses them, the exact error goes back to the model once for correction. Undoing the plan brings it back. `reinitialiser_projet` with `action` set to `nouveau` and `confirmer` set to `true` archives the project and reopens the welcome page. In the remote, typing or saying « nouveau projet » opens the same confirmation in Pages. The film used an empty session.

Read `lire_projet` for page IDs, links and the current revision. L’agent peut écrire le plan lui-même ou déléguer sa rédaction à `preparer_plan` sur le MCP de l’atelier complet. La télécommande appelle la même fonction via `POST /llm`. The remote accepts pasted text or text, Markdown and JSON files. To review a proposal, send `afficher_plan` with the serialized plan in `valeur`. Read `brouillonPlan` for edits. Use `fermer_plan` to dismiss it. When the remote applies a plan, each new page built by the template is only a draft: the remote then calls `mettre_en_forme` (MCP ou `POST /llm`, `packages/llm/forme.mjs`) for it. The model receives [the design guide](../packages/mcp/guide-design.md), the draft and the full catalog contracts, and answers with the whole page and the photos to generate as JSON. The server flattens nested components, rejects missing linked elements, unplaced photos and invented image paths, validates against the catalog, returns the error with the element in question up to twice, generates the placed photos, then replaces the page with the MCP tool `remplacer_arbre` (one version in the history). If every attempt fails, the draft stays. A photo that cannot be generated is removed with its component. If the page changed while the model worked, the user's version is kept and the redesign stops. Only pages the plan describes are redesigned: a blank page (name only) stays blank. While it runs, the server keeps `miseEnForme` (page, rank, total, start, step) in the navigation from `piloter_page`: the mockup and the remote both show it. `remplacer_arbre` keeps the project's shared components (header, footer), so a redesigned page cannot spread a changed header to every page. An external agent can call `remplacer_arbre` too, to replace a whole existing page.

A catalog can also provide templates (`gabarits` option): `appliquer_gabarit` sets the theme in free mode, replaces the project DESIGN.md, applies the template's settings to the shared components and records `gabarit` in the theme so the client loads its CSS. Templates are folders of `catalogues/dsfr/gabarits/` (`gabarit.json`, `theme.json`, `DESIGN.md`, CSS), discovered at startup; `aspect` in `gabarit.json` sets light or dark when applied. Choosing a palette keeps the template; changing the frame or restoring the original theme removes it and its settings.

The catalog can declare shared components (`communs` passed to `Coeur`): the default template keeps its header, footer and skip links identical across pages, copies any change to the other pages and gives new pages the current version. The chat model receives the project's page IDs with each request so header menus can link to `/page-id`.

`valider_plan` takes the revision, pages to create or rename and the **complete list of links to retain**. Each link has `source`, `element` and `destination`. New buttons receive IDs such as `action_0`. Invalid targets or a stale revision reject the plan. Test links in **Utiliser** mode.

## Themes

Read `lire_theme` for the active settings and revision. `proposer_palettes` lists the [42 bundled tweakcn presets and the 12 most liked community themes](../packages/themes/README.md). Pass `{"palette":"nature","aspect":"dark"}` to `modifier_theme`. Omit the target for a project-wide change. Add `surfaceId` for a page and `id` for an element. Pass the current revision to guard against concurrent writes. `restaurer_theme` clears the specified override or resets the whole project when called without a target. The default template button in Style calls `restaurer_theme` with `{"complet":true}` to also clear explicit component colors across all pages. The reset keeps the selected light, dark or system appearance, content, layout, actions and navigation. Use `complet: false` to preserve local colors. The template supplies its own palette, typeface and color reset function.

Style has five sub-tabs: Design (appearance, project frame, scope and template cards), Palettes, Couleurs, Formes (fonts, sliders and shadow) and CSS. Couleurs appears outside the official theme, Formes in Personnalisation libre and templates.

Each template also sets the layout of composed pages (image plus text): image left or right at full height, image in a rounded frame, centered title above a wide image, image inside a color block, dark band behind the title, or full-screen image with the title over it. The layout is CSS only, so it also applies to existing pages. Pages built from free stacks and grids keep their structure and only take the template's colors, fonts, buttons and cards.

Besides colors, a theme accepts `radius`, `spacing`, `letter-spacing`, the three fonts and tweakcn's six shadow variables. In Personnalisation libre and in templates, Style offers one text font among local Google Fonts and system fonts, sliders for radius, spacing and letter spacing, and the six shadow settings. A slider sends its value 350 ms after the last move. With a template, cards follow the theme radius and shadow; a shadow replaces their hairline border. When the primary color lacks 4.5:1 contrast with the background, links and text accents use the text color (`--primary-texte`).

`importer_theme` reads supported variables in `:root` and `.dark`. It ignores arbitrary CSS rules and remote assets. `exporter_theme` produces one CSS file with variables and scoped overrides. Reimporting that file only reads the global blocks. The template supplies its own styles and maps supported variables to components. The contrast indicator checks the main text and button color pairs only.

The remote recognizes explicit requests such as `Applique la palette Nature` after typing or transcription. The preview receives updates over `/theme`. Persistent sessions save themes with the workspace.

## Verification

Run `npm test` and `npm run build`. The browser checks in `essais/atelier/prototype.mjs` and `essais/atelier/themes.mjs` exercise the two-window flow and theme changes. The isolated `node essais/produit/simulation.mjs` test does not establish live model behavior.

After building, run `node essais/atelier/remote-flow.mjs` to test component validation, links, live edits and remote tabs. The separate `node essais/atelier/prompt-flow.mjs` check sends the photography brief and a follow-up to Albert using an existing server key in `ALBERT_API_KEY`. It expects a particular four-page order and five links. Its result depends on the model. Set `PORT_ESSAI` to a free port and ensure agent-browser is on PATH.

### Conversation continuity

The remote keeps typed messages, voice transcripts and replies in browser session storage, separately for each surface. Reloading the same tab restores the text. The conversation log contains no audio or attachment bytes. The model receives up to twelve messages from the active topic, retaining the opening message and the latest eleven in longer conversations. Voice follow-ups also carry the original gesture context while the recording reference remains valid. **Nouvelle demande** starts a fresh topic and leaves previous messages visible.


### Reproduce the gallery

The planner can return a section label (`rubrique`), ordered `sections` with `titre` and `texte`, and `visuels` containing catalog asset keys. The example template resolves `wave` and `wheat` locally. Inspect [the returned plan](../examples/gallery.json) and [the remote workflow](../essais/atelier/gallery.mjs).

After building, run `PLAN=examples/gallery.json node essais/atelier/gallery.mjs` to replay the saved plan in an isolated workspace. This skips model generation. Omit PLAN with Albert configured to request a fresh plan. The test checks four pages, the five required connections and the home layout at three widths. The recorded plan also includes two return links.

### Image attachments

Choose **+ Add → Reference images** in Chat. The browser reads up to four PNG, JPEG or WebP files of up to 5 MiB each as data URLs. It decodes them for preview and sends the original bytes with the next typed message. It does not recompress them. The catalog opens in a separate window. Choose **Joindre au message** to attach the component sheet.

`POST /conversation` accepts an ordered `references` array of `{numero,url}` objects. Each numbered label immediately precedes its image in the vision request. When available, the current page capture and optional catalog sheet have separate labels outside that numbering. These inputs leave the local app for the configured provider. An explicit attachment blocks text-only fallback. A provider may impose smaller limits.

**Received by model** means the vision endpoint returned HTTP success. Inspect the preview to check how the model used the files. Unconfirmed delivery keeps the draft and attachments available. Open a thumbnail in History to inspect it. Local image bytes stay in tab memory until reload. Later turns carry text history, so attach the references again to reuse them.

Run `node essais/atelier/references.mjs` without a key to check ordering and failure recovery. With Albert configured, `node essais/atelier/references.mjs --albert` sends both artworks for identification. The separate `node essais/atelier/visual-style.mjs` test sends [two button studies](../examples/button-studies.html) to Albert and checks computed styles, the untouched sibling, the component tree and navigation. Live runs consume model requests and results can vary.
