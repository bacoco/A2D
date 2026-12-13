// Le MCP travaille sur une copie. Le cœur valide l’arbre entier avant publication.
export function disposer(composants,{operation,id,repere,cote,largeur}){
  const table=new Map(composants.map(c=>[c.id,c]))
  const parent=id=>[...table.values()].find(c=>c.enfants?.includes(id))
  const objet=table.get(id)
  const origine=parent(id)
  function repartir(ligne,fixe,part=0){
    if(ligne?.component!=='Grille')throw Error('Choisissez une colonne de la grille.')
    const autres=ligne.enfants.filter(i=>i!==fixe)
    const reste=12-part
    if(reste<autres.length||(!autres.length&&reste))throw Error('Réservez au moins une unité par colonne.')
    if(fixe)table.get(fixe).largeur=part
    autres.forEach((i,k)=>{table.get(i).largeur=Math.floor(reste/autres.length)+Number(k<reste%autres.length)})
  }
  if(!objet||!origine)throw Error('Choisissez un élément de la page.')
  if(operation==='repartir'){
    repartir(origine,largeur?id:undefined,largeur)
    return composants
  }
  const cible=table.get(repere)
  const destination=parent(repere)
  if(!cible||!destination)throw Error('Emplacement absent.')
  for(let n=cible;n;n=parent(n.id))if(n===objet)throw Error('Impossible de déplacer un élément dans son contenu.')
  const sortir=cible.component==='Grille'&&['avant','apres'].includes(cote)
  if(!sortir)for(let n=origine;n;n=parent(n.id))if(n===cible)throw Error('Choisissez un repère extérieur au bloc déplacé.')
  const groupe=['GroupeBoutons','Onglets'].includes(destination.component)
  const horizontal=!groupe&&(cible.component==='Colonne'||['gauche','droite'].includes(cote))
  const decalage=Number(['droite','apres'].includes(cote))
  const colonne=cible.component==='Colonne'?cible:destination.component==='Colonne'?destination:null
  const ligne=colonne&&parent(colonne.id)
  const reserve=new Set(table.keys())
  let numero=0
  function creer(component,enfants){
    let id
    do{id='bloc_'+(++numero)}while(reserve.has(id))
    reserve.add(id)
    const c={id,component,enfants}
    table.set(id,c)
    return c
  }
  function retirer(c){
    const p=parent(c.id)
    p.enfants.splice(p.enfants.indexOf(c.id),1)
    table.delete(c.id)
  }
  const detacher=origine.component==='Colonne'&&origine.enfants.length===1&&origine!==destination
  const ancienne=detacher?parent(origine.id):objet.component==='Colonne'?origine:null
  origine.enfants.splice(origine.enfants.indexOf(id),1)
  if(detacher)retirer(origine)
  if(horizontal){
    const mobile=objet.component==='Colonne'?objet:detacher?origine:creer('Colonne',[id])
    if(detacher){mobile.enfants=[id];table.set(mobile.id,mobile)}
    if(colonne){
      ligne.enfants.splice(ligne.enfants.indexOf(colonne.id)+decalage,0,mobile.id)
      if(ancienne!==ligne)repartir(ligne)
    }else{
      const voisine=creer('Colonne',[repere])
      const nouvelle=creer('Grille',decalage?[voisine.id,mobile.id]:[mobile.id,voisine.id])
      destination.enfants.splice(destination.enfants.indexOf(repere),1,nouvelle.id)
      repartir(nouvelle)
    }
  }else{
    destination.enfants.splice(destination.enfants.indexOf(repere)+decalage,0,id)
  }
  if(ancienne&&(!horizontal||ancienne!==ligne)){
    if(ancienne.enfants.length)repartir(ancienne)
    else retirer(ancienne)
  }
  return [...table.values()]
}
