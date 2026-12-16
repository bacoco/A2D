import {communs} from './page.mjs'

// Les blocs métier restent des objets du catalogue, y compris leurs liens, actions et données.
// Seules les structures de disposition peuvent être recomposées.
export function preparation(composants){
  const table=new Map(composants.map(c=>[c.id,c]))
  const racine=table.get('root')
  if(racine.studio)throw Error('Choisissez une page de contenu.')
  const fixes=new Set([...communs.types,'NavigationPrincipale','ParametresAffichage'])
  const reserves=new Set(composants.map(c=>c.alignerAvec).filter(Boolean))
  const debut=[],fin=[],blocs=[],remplaces=new Set()
  function ajouter(id){
    const c=table.get(id)
    if(communs.derniers.includes(c.component))fin.push(id)
    else if(fixes.has(c.component)||reserves.has(id))debut.push(id)
    else if(['Grille','Colonne','Conteneur','Pile'].includes(c.component)&&c.enfants?.length){
      remplaces.add(id)
      c.enfants.forEach(ajouter)
    }else blocs.push(id)
  }
  racine.enfants.forEach(ajouter)
  if(!blocs.length)throw Error('Ajoutez du contenu à cette page avant de demander des variantes.')
  const titres=blocs.filter(id=>table.get(id).component==='Titre')
  const titre=titres.find(id=>table.get(id).niveau===1)??titres[0]
  const visuels=blocs.filter(id=>table.get(id).component==='ContenuMedias')
  const reference=composants.some(c=>['ChampSaisie','CaseACocher','ListeDeroulante'].includes(c.component))?'preferences':'dossier'
  function composer(plan){
    let n=0
    const liste=structuredClone(composants.filter(c=>!remplaces.has(c.id)))
    const root=liste.find(c=>c.id==='root')
    delete root.composition
    root.presentation=({A:'lecture',B:'pratique',C:'impact'})[plan.axe]
    function creer(component,enfants,extra={}){
      let id
      do{id='disposition_'+(++n)}while(table.has(id))
      liste.push({id,component,enfants,...extra})
      return id
    }
    const lignes=plan.lignes.map(ligne=>{
      const colonnes=ligne.map(({blocs:ids,largeur,fond})=>{
        const enfants=ids.length>1||fond&&fond!=='standard'?[creer('Pile',ids,fond?{fond}:{})]:ids
        return ligne.length===1?enfants[0]:creer('Colonne',enfants,{largeur})
      })
      return colonnes.length>1?creer('Grille',colonnes):colonnes[0]
    })
    root.enfants=[...debut,creer('Pile',lignes),...fin]
    const principal=liste.find(c=>c.id===titre)
    if(principal){
      principal.tailleTitre=plan.taille
      principal.alignement=plan.alignement
    }
    return liste
  }
  return {blocs,reference,composer,visuels,titre}
}
