# Default example template · DSFR

This example connects Shape to the French State Design System through `@codegouvfr/react-dsfr` 1.36.2, which includes DSFR 1.14.2. The references in `fiches.json` point to the [published component documentation](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants). See the [integration notes](../../essais/etape-0/jonction/RAPPORT.md) for A2UI host constraints.

Shape is an independent project. Use of the design system and the French State brand is restricted to authorized services. The example reserves a brand slot and omits the State brand from its header and footer. Shape's [license](../../LICENSE.md) grants no rights to those assets.

## Catalog

The generator reads `contrats.ts` and `lots.mjs`. Its 60 contracts include the reserved brand slot, layout containers and four beta entries. French API identifiers remain unchanged. Each contract describes properties, required fields, allowed children and usage guidance. The `metadata.extensions.dsfr` entry records the component, class, status and reference link. The component sheet shows one example per entry.

| Group | Examples |
| --- | --- |
| Management screens | Headings, paragraphs, buttons, form controls, tables, badges, tags, alerts, tabs, cards, breadcrumbs and pagination |
| Page structure | Header, footer, main navigation, side menu, brand slot and skip links |
| User flows | Step indicator, form, password, file upload, switch, segmented control, slider, search, modal, accordion, contents and tooltip |
| Content | Tiles, callouts, quotes, media, banners, transcripts, sharing, language and display settings, sign-in buttons, consent and newsletter controls |
| Layout | Grid, column, stack and container |
| Beta examples | Signed-in header, dropdown menu, rich select and tertiary navigation |

The deprecated file download component is excluded. `Libre` renders sanitized HTML for a request outside the catalog, without model-supplied CSS. The editor flags this exception.

## Composition and limits

- `Page` is the root. Skip links, headers and navigation precede the main content. The footer follows it.
- Header: `Entete` uses react-dsfr's `Header`, and every part is a property the model can change on request: service name (`titre`, `tailleTitre` up to `geante`, `styleTitre`, `couleur`, `alignement`), `sousTitre`, `badge`, brand block (`ministere`, `tailleMarque`, `marque: aucune` to hide it, also on `PiedPage`), `fond`, quick-access buttons (`accesRapides`), search bar (`recherche`, `texteRecherche`) and the main menu (`navigation`, `rubriqueActive`). An empty string or list removes a part. Menu and button links use `/page-id` to open a project page in **Utiliser** mode, or an `https` address. A legacy `NavigationPrincipale` is still accepted and shown inside the header.
- Templates (`gabarits/`): each one bundles `theme.json` (light and dark variables), a CSS file scoped to `[data-gabarit=…] [data-surface]`, a `DESIGN.md` the model follows, and `gabarit.json` (A2UI settings for the shared header and footer, plus an example page). `appliquer_gabarit` applies one to the whole project; `restaurer_theme` removes it. **Épure** is inspired by Apple product pages without their brand, logo or content: system font, one blue action color, hidden brand block, contrasts checked at 4.5:1 or more.
- Each folder of `gabarits/` is one template, found automatically (`index.mjs`, `palette.ts`, `Theme.tsx`). Épure has its own CSS; the others share `commun.css`, driven by `--g-*` settings in their `style.css` (title font, weight and case, button and card shapes, header). Their colors come from the public DESIGN.md files of the ten most-installed designs on getdesign.md (15 December 2026); every text contrast is at least 4.5:1, checked by `catalogue.test.mjs`. `aspect` in `gabarit.json` switches to dark for dark-only designs (Nuit, Piste). Each DESIGN.md also prescribes its own page structure (A2UI JSON, validated by `catalogue.test.mjs`): left or centered hero, split columns, tiles, search, steps, FAQ accordions, highlight.
- Shared template: `communs` in `page.mjs` lists the components kept identical on every page (`Entete`, `EnteteConnectee`, `PiedPage`, `LiensEvitement`). Changing one on any page copies it to the others, and a new page starts with the current ones; `rubriqueActive` stays per page.
- `Grille` contains columns totaling 12 units. `GroupeBoutons` and `Onglets` each allow a single child type.
- `Formulaire` accepts the controls listed in `lots.mjs`. It does not submit data. `controle.mjs` validates links and media.
- The `fond` property accepts eleven named shades or `standard`. Target `root` for the whole page. The `jourNuit` control belongs at the root and appears in the header or a dedicated top row.
- Beta examples combine existing components and HTML controls. Transcripts use an accordion. Consent stays local to the view. Choosing a language does not translate the application.
- Brand block: every new DSFR page starts with an `Entete` and ends with a `PiedPage`, both showing the Marianne, the ministry name and the motto. The default ministry name lives in `marque.mjs` (official name read on info.gouv.fr and in decree 2026-588 of 1 July 2026); each header or footer can override it with its `ministere` property, one line per line break. `BlocMarque` shows the block alone. The DSFR is reserved for State services (see the usage scope in [docs/etude.md](../../docs/etude.md)): these are internal mock-ups, do not publish them as a public site.
- Sign-in, search, newsletter and upload controls have no business backend. Browser tests do not certify accessibility or visual compliance. Custom themes may depart from the official design rules.
