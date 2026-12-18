export type Cible={id:string,chemin?:string}
export type Interaction={source:string,element:string,destination:string}

export function interactionLiee(el:Element,source:string,liens:Interaction[]){
  if(el.closest(':disabled,[aria-disabled=true]'))return
  const ids=[localiser(el)?.id]
  for(let n=el.closest<HTMLElement>('[data-noeud]');n;n=n.parentElement?.closest('[data-noeud]')??null)ids.push(n.dataset.noeud)
  return ids.map(id=>liens.find(l=>l.source===source&&l.element===id)).find(Boolean)
}

export const destinationLiee=(el:Element,source:string,liens:Interaction[])=>interactionLiee(el,source,liens)?.destination

export const lienExterne=(adresse:string)=>/^https?:\/\//i.test(adresse)
export function destinationAncre(adresse:string,pages:{id:string}[]){
  if(lienExterne(adresse))return adresse
  const page=adresse.replace(/^[/#]+|\/+$/g,'')
  if(pages.some(p=>p.id===page))return page
  if(!page)return pages[0]?.id
}

export function localiser(el:Element):Cible|undefined{
  const racine=el.closest<HTMLElement>('[data-noeud]')
  if(!racine)return
  const enfant=el.closest<HTMLElement>('[data-enfant]')??el.closest('[role=tab]')?.querySelector<HTMLElement>('[data-enfant]')
  if(enfant&&racine.contains(enfant))return {id:enfant.dataset.enfant!}
  const indices:number[]=[]
  let n=el
  while(n!==racine&&n.parentElement){
    indices.unshift(Array.from(n.parentElement.children).indexOf(n))
    n=n.parentElement
  }
  const cellule=el.closest('td,th')
  const chemin=racine.dataset.matrice&&cellule instanceof HTMLTableCellElement&&cellule.parentElement instanceof HTMLTableRowElement
    ?(cellule.closest('thead')?'entetes':'lignes/'+cellule.parentElement.sectionRowIndex)+'/'+cellule.cellIndex
    :'dom/'+indices.join('/')
  return {id:racine.dataset.noeud!,chemin}
}
