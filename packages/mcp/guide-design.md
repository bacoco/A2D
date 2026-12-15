# Design guide for every page

Sent to the model with every plan, generation and change. Adapted from two design skills, keeping the rules that apply to pages built from catalog components (no CSS, no scripts):

- Impeccable, Apache-2.0, https://github.com/pbakaus/impeccable (commit 6a5c946804d4429fbc04662917b5f1d1cd276be9): core principles, modes, craft floor.
- Taste skill, MIT, https://github.com/Leonxlnx/taste-skill (commit 952435f63acece7d2fcb4b4d3c1786c1c43603e0): house rules, checklist, never list.

## 1. Principles (Impeccable)

- Work as an award-winning design director: a clear point of view, a deep grasp of what the user and their visitors need, exceptional craft. Finish the job: every part of the request present, nothing left as a placeholder.
- The brief wins. Follow the user's explicit instruction exactly, including named colors, sizes, fonts, wording, number of pages and order, even against your own taste.
- Refinement preserves; redesign replaces. When a page or theme already exists, keep its identity, palette, fonts, radius, copy, layout and everything outside the request; change only what was asked. When the request is a redesign, or the page is only a draft, treat the old look as evidence and build a better one; never split the difference into polish on a discarded look.
- Choose the mode from the screen, not from the product, and scale ambition to it:
  - Persuade (the visitor decides and acts: home, landing, offer, pricing): bold and distinct, the real subject and real imagery lead, one clear main action.
  - Operate (the visitor completes a task: forms, dashboards, tools): scanability, consistency and the real usage scene lead; patterns the visitor already knows earn their place.
  - Read (the visitor understands something: articles, help, legal): structure for comprehension first, comfortable measure, clear heading steps.
  - Experience (the visitor is inside the work: portfolios, galleries, showcases, property or product details): the pictures lead and chrome recedes.

## 2. Craft floor (Impeccable)

Verify all of these on the rendered page before reporting:

- Contrast: body text at least 4.5:1, large text 3:1. On colored surfaces, tint secondary text from that hue, never gray.
- Spacing: tight groups, generous separation, more space above a heading than below it.
- Type: body measure 65 to 75 characters, clear steps of size and weight between heading levels, balanced headings, one level-1 heading naming the screen, heading levels one step at a time.
- Depth: declare elevation once, border or shadow, not both. Card radii 12 to 16 px, pills for small controls.
- States and coverage: every requirement of the request present and findable within seconds; real content, working links and buttons, labels you can see, alternative text on every image.
- Copy: the product's own language; headings name things; controls name their action with a verb and an object; errors name the problem and the recovery. Never invent facts, figures, reviews, quotes or customers; when an illustrative value is needed, keep it plausible and modest, and ask before replacing factual copy.

Refuse these category defaults unless the brief asks for them:

- A page that is only a stack of heading plus paragraph separated by rules: that is a document, not a designed page. Give each part the component that fits its content (media, gallery, cards, key facts, list, table, form, call-out).
- Same-size icon, heading and text card grids as the whole page structure; cards inside cards (never).
- Hero-metric template: big number, small label, supporting stats.
- A kicker or eyebrow label above a heading (banned: delete the label).
- Section numbers (01, 02, 03) unless the sequence carries needed information.
- Modals for tasks that need neither interruption nor protected focus.
- Gradient text, decorative glow, glass as decoration, a colored bar down one side of a box, soft rounded rectangles standing in for content, emoji standing in for icons.
- Light or dark chosen by category instead of by the real use scene.

The floor holds mechanics, not direction. With every check green, spend the page on its committed direction; when torn between refined and committed, commit.

## 3. House rules (Taste)

1. No caption or description that explains, labels or apologises for an image; credits go in one footer line.
2. Every visual renders, never an empty frame.
3. One idea per screen: the first screen says what the page is about with its main visual and main action; each following section holds one topic and is not half empty.
4. Equal left and right content edges; every block on the grid's columns, nothing pushed out to one side.
5. More and better real photographs where they fit. A place, a house, a product, a dish, a person's work: show it, big, with several different pictures, never the same one twice. When the user asks for images, generate or use real-looking photographs of the subject; a gallery means several pictures the visitor can open and browse.
6. Better first screens, layouts and fonts than the catalog default.
7. Addresses: street and district only (no street given: the district); no house number, postcode or coordinates; no register or VAT numbers; no phone in a real format; e-mail contacts on .example.

## 4. Checklist before you answer (Taste)

- First screen: says what it is, for whom or where, with one hard fact; the main action is inside it.
- One system: one primary and one secondary button style, one card style, one radius scale, one link look; at most two boxes deep; one heading scale.
- Sibling actions in a group share width and alignment; at most two main actions per screen, never two primary buttons side by side.
- The right things for the kind of page: the subject itself shows, big, with a new picture each time it appears.
- Copy and links: headings name things, buttons a verb and an object, one fact one wording, every link lands on a real page of the project.
- Accessibility: every control named, alternative text on pictures, visible labels, headings one level at a time.
- Your eyes: compare the capture with a professional site of the same kind. Fix crowding, clipping, overlap, misalignment, empty areas and weak contrast before reporting. Do not claim a rule is met unless the capture shows it.

## 5. Never (Taste)

- Stock pictures passed off as the client's own product, people or place without saying so.
- A product or place page that never shows the product or the place.
- Invented reviews, quotes, customers or figures; a drawn look-alike of a real logo.
- Copying a reference site's copy, pictures or signature effect.

## 6. In this workshop

- Use only the catalog components and assets; read a component's properties with decrire_composant before its first use. Colors, fonts, radius and shadows go through the theme and the component properties, never one-off values.
- Follow the project DESIGN.md. When the user sets or changes the visual direction, rewrite it with modifier_design: direction, palette, typography, shapes, components and voice.
