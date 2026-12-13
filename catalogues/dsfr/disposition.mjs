// Le MCP travaille sur une copie. Le cœur valide l’arbre entier avant publication.
export function disposer(composants,{operation,id,repere,cote,largeur}){
  const table=new Map(composants.map(c=>[c.id,c]))
  const parent=id=>[...table.values()].find(c=>c.enfants?.includes(id))
  const objet=table.get(id)
  const origine=parent(id)
  function repartir(ligne,fixe,part){
    if(ligne?.component!=='Grille')throw Error('Choisissez une colonne de la grille.')
    const autres=ligne.enfants.filter(i=>i!==fixe)
    const reste=12-part
    if(reste<autres.length||(!autres.length&&reste))throw Error('Réservez au moins une unité par colonne.')
    if(fixe)table.get(fixe).largeur=part
    autres.forEach((i,k)=>{table.get(i).largeur=Math.floor(reste/autres.length)+Number(k<reste%autres.length)})
  }
  if(!objet||!origine)throw Error('Choisissez un élément de la page.')
  if(operation==='repartir'){
    if(largeur)repartir(origine,id,largeur)
    else if(origine.component==='Grille')reorganiser(table,table,origine.id)
    else throw Error('Choisissez une colonne de la grille.')
    return [...table.values()]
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
    }else{
      const voisine=creer('Colonne',[repere])
      const nouvelle=creer('Grille',decalage?[voisine.id,mobile.id]:[mobile.id,voisine.id])
      destination.enfants.splice(destination.enfants.indexOf(repere),1,nouvelle.id)
    }
  }else{
    destination.enfants.splice(destination.enfants.indexOf(repere)+decalage,0,id)
  }
  if(ancienne&&!ancienne.enfants.length)retirer(ancienne)
  return [...table.values()]
}

// Seules les lignes dont le contenu a bougé perdent leurs largeurs manuelles.
export function reorganiser(avant,table,forcer){
  const lignes=new Set()
  const structure=['Grille','Colonne','Pile','Conteneur']
  function remplir(c){
    if(c.largeurPct>0&&c.largeurPct<100)c.largeurPct=100
    if(structure.includes(c.component))for(const i of c.enfants??[])remplir(table.get(i))
  }
  function reperer(elements){
    const parents=new Map()
    for(const c of elements.values())for(const id of c.enfants??[])parents.set(id,c)
    for(const c of elements.values()){
      if(!c.enfants)continue
      const a=avant.get(c.id)?.enfants,b=table.get(c.id)?.enfants
      if(a?.length===b?.length&&a?.every((id,i)=>id===b[i]))continue
      if(elements===table&&b)for(const id of b)if(!a?.includes(id))remplir(table.get(id))
      for(let n=c;n;n=parents.get(n.id))if(n.component==='Grille')lignes.add(n.id)
    }
  }
  if(forcer)lignes.add(forcer)
  else {reperer(avant);reperer(table)}
  function vide(id){
    const c=table.get(id)
    return c&&structure.includes(c.component)&&c.enfants?.every(vide)
  }
  function retirer(id){
    for(const enfant of table.get(id).enfants)retirer(enfant)
    table.delete(id)
  }
  for(const id of lignes){
    const ligne=table.get(id)
    if(ligne?.component!=='Grille'||!Array.isArray(ligne.enfants))continue
    const utiles=ligne.enfants.filter(i=>!vide(i))
    if(!utiles.length){
      const parent=[...table.values()].find(c=>c.enfants?.includes(id))
      if(parent){parent.enfants=parent.enfants.filter(i=>i!==id);retirer(id)}
      continue
    }
    for(const i of ligne.enfants)if(!utiles.includes(i))retirer(i)
    ligne.enfants=utiles
    if(utiles.length>12)throw Error('Une ligne peut contenir au maximum douze colonnes.')
    remplir(ligne)
    utiles.forEach((i,k)=>{table.get(i).largeur=Math.floor(12/utiles.length)+Number(k<12%utiles.length)})
  }
}
