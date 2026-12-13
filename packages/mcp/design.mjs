export const designSources = {
  Impeccable: 'https://github.com/pbakaus/impeccable/tree/6a5c946804d4429fbc04662917b5f1d1cd276be9/.agents/skills/impeccable',
  Taste: 'https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill'
}

// Guide envoyé au modèle à chaque génération ou retouche, adapté des règles d'Impeccable (principes, craft floor) et de Taste (checklist).
export const designGuidance = [
  'Design guide, applied to every request.',
  'The brief wins: follow the user’s explicit instruction exactly, including named colors, sizes, fonts and wording, even against your own taste.',
  'Refinement preserves: when the page or theme already exists, keep its identity, palette, fonts, radius, copy, layout and everything outside the request; change only what was asked. Replace the look only when the user asks for a redesign.',
  'Without an existing design, commit to one deliberate direction suited to the subject: pick a fitting palette and font pairing through the theme instead of leaving the default look.',
  'Match ambition to the screen: a task or reading screen favors precision, scanability and restraint; a landing or showcase screen may be bolder, with the real subject or imagery leading.',
  'One system: one primary and one secondary button style, one radius scale, one card style, at most two boxes deep, never cards inside cards. Sibling actions in a group share width and alignment. Equal left and right content edges.',
  'Hierarchy: one level-1 title naming the screen, clear steps between heading levels, more space above a heading than below it, tight groups and generous separation, readable line length.',
  'Color and contrast: a restrained palette applied through the theme rather than one-off colors, body text contrast at least 4.5:1 and large text 3:1, visible focus. No gradient text, decorative glow or side bars on boxes.',
  'Copy: use the product’s own language, headings name things, buttons name their action with a verb and an object, at most two main actions per screen. Never invent facts, figures, reviews or claims; ask before replacing factual copy.',
  'Use only the available catalog components and assets, and give every image a meaningful alternative text.',
  'Check the rendered result before reporting: fix clipping, overlap, crowding, misalignment and weak contrast.',
  'Follow the project DESIGN.md. When the user sets or changes the visual direction, rewrite it with modifier_design: direction, palette, typography, shapes, components and voice.'
].join(' ')

export const designParDefaut='# DESIGN.md\n\nNo project design reference yet. Follow the live theme and the design guide. At the first visual direction, record it here: direction, palette, typography, shapes, components and voice.'

/** Ce qui accompagne chaque appel du modèle : le DESIGN.md du projet, puis le thème en place. */
export function referenceDesign(design,theme,surfaceId){
  return 'Project DESIGN.md, the design reference for every change:\n'+(design||designParDefaut)+'\n'+designActuel(theme,surfaceId)
}

const reperes=['background','foreground','primary','primary-foreground','secondary','accent','muted','border','radius','font-sans','font-serif','spacing']
const extraire=v=>v&&Object.fromEntries(reperes.filter(k=>v[k]).map(k=>[k,v[k]]))

/** Le design en place, à rappeler au modèle avec chaque demande : thème du projet, exceptions de la page et éléments stylés. */
export function designActuel(theme,surfaceId){
  const styles=theme?.styles??{}
  const page=extraire(styles[surfaceId]?.light)
  const elements=Object.keys(styles).filter(k=>k.startsWith(surfaceId+'/')).map(k=>k.slice(surfaceId.length+1))
  return 'Current design to keep unless the user asks otherwise: '+JSON.stringify({
    mode:theme?.mode??'officiel',
    projet:extraire(styles['*']?.light)??'default catalog theme',
    ...(page?{page}:{}),
    ...(elements.length?{elementsStyles:elements}:{})
  })
}
