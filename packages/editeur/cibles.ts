export type Cible={id:string,chemin?:string}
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
