# Shape — Agent to Design

**Describe an app in Claude Code or Codex. Try it in the browser. Edit it by voice.**

Shape est un **serveur MCP**. Claude Code, Codex ou un autre client MCP peut créer et relier des pages, comparer trois variantes, modifier les composants et exporter la maquette. La télécommande et l’agent travaillent sur le même projet.

[**Piloter Shape par MCP**](docs/mcp.md) · [Tous les outils et leurs arguments](docs/outils-mcp.md)

<a href="https://bacoco.github.io/Shape/"><img src="docs/videos/images/decouvrir-0.webp" alt="Découvrir Shape — Du croquis à la maquette"></a>

[**Voir le film de présentation · 2 min 22**](https://bacoco.github.io/Shape/) · [25 démonstrations vidéo](https://bacoco.github.io/Shape/videos/) · [Galerie des interfaces](https://bacoco.github.io/Shape/#galerie)

## Commencer ou reprendre un projet

Choisissez **Nouveau projet** à l’accueil, donnez-lui un nom et décrivez vos premières pages dans le chat. Le projet en cours reste accessible dans les archives.

Dans **Mes projets**, cliquez sur le nombre d’esquisses pour ouvrir le canevas. Cliquez sur une vignette pour ouvrir sa page. **Renommer** change le nom du projet et conserve le nom de chaque page. [Voir le parcours en images](essais/accueil/README.md#mes-projets).

## Le canevas réunit toutes vos pages

[**Organiser le canevas libre · 32 s**](https://bacoco.github.io/Shape/videos/#libre) · [Comparer et retoucher en grille · 38 s](https://bacoco.github.io/Shape/videos/#canevas) · [Trois boutons, trois pages · 50 s](https://bacoco.github.io/Shape/videos/#relier) · [Chat et MCP · 47 s](https://bacoco.github.io/Shape/canevas/#pilotage) · [Guide du canevas](docs/canevas.md) · [Toutes les fonctions par usage](docs/site.md)

Cliquez sur **Pages** dans la télécommande ou sur **Ouvrir le canevas** à l’accueil. Glissez les titres pour disposer vos maquettes. Activez **Liens**. Chaque bouton a son rond. Faites glisser celui de « Voir les séances » sur la page des séances, puis reliez « Mon billet » à la confirmation. Cliquez sur un trait pour l’isoler, faites glisser le point d’arrivée pour changer de page ou sélectionnez **Supprimer le lien**. Les mêmes liens sont modifiables depuis le [chat et le MCP](docs/canevas.md#pour-les-agents-mcp). **Terminer** quitte le mode Liens. **Modifier** ouvre la page choisie. **Retour au canevas** retrouve votre cadrage.

[![Le canevas de Shape avec les quatre pages de l’Atelier du Port et leurs liens](docs/videos/images/libre-3.webp)](https://bacoco.github.io/Shape/videos/#libre)

## Installation — à copier dans Claude Code

```text
Installe Shape depuis https://github.com/bacoco/Shape et connecte-le à Claude Code.
```

## Ink Club

[Watch with sound · 43 seconds](https://github.com/bacoco/Shape/raw/main/docs/media/a2d.mp4) · [See the actual screens](docs/media/ink-pages.webp) · [Inspect all four component trees and six links](examples/ink-club.json)

### Exact prompt from the video

Paste this into **Claude Code** with Shape already connected. The recording starts with an empty project. You can give the same brief to **Codex**.

```text
Use Shape MCP to build Ink Club, a printmaking workshop app. Read the design guide. Give the four linked screens an editorial layout with ivory paper, forest ink and orange accents. Use the Wave and Wheat artwork. Include a session picker, sign-up form and confirmation. Open in Run mode.
```

[Set up an empty project](docs/lancement.md#start-with-an-empty-project) to follow the recording. If you have an existing project, ask your agent to preserve its pages and links before adding a new flow.

## What happens in the recording

| Time | Watch for |
| --- | --- |
| 0:00 | Speak into the remote to switch the editorial prototype to its dark palette. |
| 0:04 | Type the prompt above in Claude Code. Claude reads the design guide and inspects the catalog, creates the screens through MCP and switches to Run. |
| 0:12 | Open Pages to see the four destinations. Choose a session, fill in the form and return from confirmation. |
| 0:23 | Select **Choose a session** in Edit. Open Chat and attach two numbered references. |
| 0:35 | Click the restyled button. It still opens the session picker. |

The film uses one Claude Code session and its Shape project. The terminal and browser recordings are cropped, with click markers and shortened waits. The opening shows a later voice edit. We paired the generated light palette with a dark palette for the recording, then switched back to light before walking through the flow.

The French voice commands were synthesized locally and played into the remote’s recorder. Albert transcribed them. The captions translate them into English. The visual edit used Gemma through Albert. The session options and form illustrate a prototype. They do not reserve a place or send an email.

<details>
<summary>Compare the project before and after the reference edit</summary>

![Ink Club with the original forest-green button and the Pages tab](docs/media/ink-pages.webp)

![Ink Club with the raised terracotta button and the same four destinations](docs/media/ink-finish.webp)

The [exported plan](examples/ink-club.json) contains the page components and links read back from MCP before the voice and style edits. Your agent can choose other layouts or identifiers on a new run.

</details>

## Another example — an art guide

**Automatic creation.** Paste or dictate this in your connected agent's chat.

> Use Shape MCP. Create a four-page art guide in English. Home is called Art in Motion and shows the Great Wave. Link to The Great Wave by Hokusai and Wheat Field with Cypresses by Van Gogh. Show each artwork on its page with two short observations. Link both to Compare with both images, then back home. Preserve existing pages and links. Open Home in Run mode and check the destinations.

An agent can use `lister_composants` and `decrire_composant` to design each screen itself. It reads `lire_projet`, submits the four component trees and complete link list together with `valider_plan`, then calls `piloter_page` with the home ID and `mode: "Utiliser"`. Inspect `lire_parcours` and try the buttons in the preview. This route needs no model key on the Shape server. [Runnable example with custom component trees](examples/review.mjs).

**Avec le modèle de Shape.** Si un [modèle est configuré](docs/technique.md#model-configuration), demandez à Claude Code d’utiliser [l’exemple de génération](examples/from-prompt.mjs) avec la même description. Les pages s’ajoutent au projet existant.

**Review first.** Send the brief in the remote's Chat tab or ask your agent to show the draft with `commander_telecommande`, action `afficher_plan`. Review the text and destinations in Pages, then choose **Apply plan**. The default UI is French. To use English for Chat and Pages, open the [English remote](http://127.0.0.1:5310/?voix&duo&surface=maquette&lang=en). Some controls and model replies may still appear in French.

[View the saved model plan](examples/gallery.json) · [Connect buttons to pages](https://bacoco.github.io/Shape/canevas/#relier) · [Change links through chat and MCP](https://bacoco.github.io/Shape/canevas/#pilotage) · [See the resulting link](essais/accueil/liens-arrivee.png)

## Use reference images

In Ink Club, select **Edit**, then click **Choose a session** in the preview. Switch to **Chat → + Add → Reference images** and attach [Image 1](docs/media/shape.png) followed by [Image 2](docs/media/depth.png). Check their numbers in the [recorded chat](docs/media/ink-chat.png). Press Enter to send this instruction.

> Use Image 1 for the shape and color of “Choose a session” and Image 2 for its shadow. Keep the link. Match them with #B23B1B, a 50px radius and a 0 4px 0 #7D2A13 shadow.

The first style request was refused. The filmed retry names the values as well as the references. The model scoped the change to `home/action_0`. The button acquired a terracotta fill, a 50 px corner radius and a 4 px shadow. Switching back to Run and clicking it opened the session picker. [Compare the result](docs/media/ink-finish.webp).

The remote sends the actual images with their numbers to the configured vision model. Choose up to four PNG, JPEG or WebP files, each up to 5 MiB. Use **History** to reopen them before reloading. Reattach files for later turns. Check [model settings and data handling](docs/technique.md#image-attachments) before sending sensitive material.

## How page design works

The planning model chooses pages, sections, artwork and links. The template turns each new page into a first draft of editable components; in the workshop, the model then redesigns every draft page in one call with the design guide and the full catalog contracts, the server validates it, places the photos it asked for and sends errors back for correction. If that step fails, the draft stays. The gallery uses two built-in public-domain works from The Met, [Hokusai’s Great Wave](https://www.metmuseum.org/art/collection/search/45434) and [Van Gogh’s Wheat Field with Cypresses](https://www.metmuseum.org/art/collection/search/436535). Chat references guide the model separately from those page assets.

Shape advertises `lire_guide_design` in its MCP server instructions. That tool gives the agent the design guide in [packages/mcp/guide-design.md](packages/mcp/guide-design.md): the rules of [Impeccable](https://github.com/pbakaus/impeccable) (principles, modes, craft floor; Apache-2.0) and [Taste](https://github.com/Leonxlnx/taste-skill) (house rules, checklist, never list; MIT) that apply to pages built from catalog components. The workshop's own model receives the same guide with every plan, generation and change. An agent with either full skill installed can also load it in its own session.

Ink Club uses the catalog's editorial composition and a [custom palette](examples/ink-club-theme.json). The component catalog still supplies the interactive controls.

## Work from the remote

- **Chat** — Hold the microphone and release to send, or type and press Enter. Shift+Enter adds a line. Follow-up questions keep the topic across voice and text. Start a new topic with **Nouvelle demande**. Use **+** for image references and the component sheet. Built-in chat accepts Albert or an OpenAI-compatible endpoint. Set `A2UI_VISION=0` for text-only models. Voice transcription requires Albert and local microphone permission.
- **Édition** — Select an element, Shift-click several, annotate, move or resize them. Use numbered markers to identify targets. Under **Au clic**, link a button to an existing page, create a destination, open a URL or go back.
- **Pages** — Open the canvas with **Pages**. Enable **Links** and drag the dot on a button to its destination. Select the connection to highlight it, move its endpoint to another page, or delete it. The remote chat and MCP edit the same links. Use **+** for a blank page or import a PRD. Duplicate a variant to compare screens and copy selected elements. Reset a page, archive a project or restore the example from **Réinitialiser et restaurer**.
- **Header and footer** — Ask for any change to the header (service name, size, italics, color, position, subtitle, badge, sign-in buttons, search, menu) without selecting it. Header, footer and menu are shared by every page, and menu entries open the matching page in Run mode.
- **Style** — Pick a template under **Cadre du projet**: **Épure** gives the whole project a sober, airy look inspired by Apple product pages (translucent header, large tight headings, pill buttons, rounded cards) with its own DESIGN.md; **DSFR d’origine** brings everything back. Ten more templates follow the ten most-installed public DESIGN.md files on getdesign.md (Argile, Encre, Carnet, Escale, Nuit, Indigo, Atelier, Azur, Piste, Papier), without their brands, logos or signature effects. Try 42 bundled tweakcn presets, switch light and dark appearances, or scope a change to a page or element. Restore the template colors without losing content or navigation.
- **Bottom bar** — Undo, redo, switch to Run with the play icon, or use the microphone from any tab. A plan can be undone as a group while its history is intact.

## Build your own integration

Use `etat_telecommande` and `commander_telecommande` with the remote’s original `surfaceId` (normally `maquette`). Use the active page ID for page edits. Read the current revision before writing. **A plan replaces the link list**, so include every existing link you want to keep. The remote requires a local user gesture for microphone access.

[Guide d’installation pour Claude Code](docs/lancement.md) · [MCP tools and model settings](docs/technique.md) · [Theme sources](packages/themes/README.md)

## Default example template

Shape ships with [DSFR as its default example](catalogues/dsfr/README.md). It supplies the component catalog and sample workflow and is currently the only template wired into the launcher. Its branding and usage restrictions apply to that example.

## License

Shape is available under the [Etalab Open Licence 2.0](LICENSE.md). Third-party code and assets retain their own licenses.
