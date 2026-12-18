import {readFileSync} from 'node:fs'

export const designSources = {
  Impeccable: 'https://github.com/pbakaus/impeccable/tree/6a5c946804d4429fbc04662917b5f1d1cd276be9/.agents/skills/impeccable',
  Taste: 'https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill'
}

// Guide envoyé au modèle à chaque plan, génération ou retouche : règles d'Impeccable et de Taste applicables à des pages de composants (guide-design.md, sources et licences en tête).
export const designGuidance=readFileSync(new URL('./guide-design.md',import.meta.url),'utf8')

export const designParDefaut='# DESIGN.md\n\nLe projet n’a pas encore de référence visuelle. Suis le thème actuel et le guide. Consigne ici la première direction visuelle, la palette, la typographie, les formes, les composants et le ton.'

/** Ce qui accompagne chaque appel du modèle : le DESIGN.md du projet, puis le thème en place. */
export function referenceDesign(design,theme,surfaceId){
  return 'Référence DESIGN.md du projet pour chaque modification:\n'+(design||designParDefaut)+'\n'+designActuel(theme,surfaceId)
}

const reperes=['background','foreground','primary','primary-foreground','secondary','accent','muted','muted-foreground','card','card-foreground','secondary-foreground','border','radius','font-sans','font-serif','spacing']
const extraire=v=>v&&Object.fromEntries(reperes.filter(k=>v[k]).map(k=>[k,v[k]]))

/** Le design en place, à rappeler au modèle avec chaque demande : thème du projet, exceptions de la page et éléments stylés. */
export function designActuel(theme,surfaceId){
  const styles=theme?.styles??{}
  const page=extraire(styles[surfaceId]?.light)
  const elements=Object.keys(styles).filter(k=>k.startsWith(surfaceId+'/')).map(k=>k.slice(surfaceId.length+1))
  return 'Design à conserver sauf demande contraire: '+JSON.stringify({
    mode:theme?.mode??'officiel',
    projet:extraire(styles['*']?.light)??'thème par défaut du catalogue',
    ...(styles['*']?.darkIndependant?{sombre:extraire(styles['*'].dark)??{}}:{}),
    ...(page?{page}:{}),
    ...(elements.length?{elementsStyles:elements}:{})
  })
}
