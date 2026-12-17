import {z} from 'zod'
import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {Coeur} from '../coeur/index.mjs'
import {changement} from './dictee.mjs'

export function propositions(outil,options,chaine){
  const {coeur,doc}=options
  const dossiers=options.propositions??=new Map()
  const ref={surfaceId:chaine}
  const version=z.number().int().positive()
  const choix={...ref,version,proposition:z.string().uuid(),indices:z.array(z.number().int().nonnegative()).min(1)}
  const numero=id=>coeur.versions(id).at(-1)?.numero
  function identifier(operations,initial,version){
    const pris=new Set(initial.components.map(c=>c.id))
    let rang=0
    function attribuer(op){
      if(!op||typeof op.component!=='string')throw Error('Définition du composant attendue.')
      let id
      do{id='ajout_'+version+'_'+(++rang)}while(pris.has(id))
      pris.add(id)
      const proprietes={...op.proprietes}
      if(Array.isArray(proprietes.enfants))proprietes.enfants=proprietes.enfants.map(attribuer)
      let component=op.component
      if(!Object.hasOwn(doc.components,component)){
        const noms=Object.keys(doc.components).filter(n=>n.localeCompare(component,'fr',{sensitivity:'base'})===0)
        if(noms.length===1)component=noms[0]
      }
      return {...op,component,id,proprietes}
    }
    return operations.map(op=>op.operation==='ajouter_composant'?attribuer(op):op)
  }
  function simuler(p,indices){
    // Deux changements de largeur peuvent être valides uniquement ensemble.
    const c=new Coeur(doc,undefined,coeur.reorganiser)
    const {surfaceId,components,dataModel}=p.initial
    c.appliquer('creer_surface',{surfaceId,composants:components,donnees:dataModel})
    p.operations.forEach(({operation,...args},i)=>{
      if(!indices.includes(i))return
      if(operation==='placer'||operation==='repartir'){
        if(!options.disposer)throw Error('Disposition indisponible pour ce catalogue.')
        const composants=options.disposer(c.lire(surfaceId).components,{operation,...args})
        c.appliquer('remplacer_arbre',{surfaceId,composants,deplacement:operation==='placer'})
      }else c.appliquer(operation,{...args,surfaceId})
    })
    const resultat=c.lire(surfaceId)
    coeur.appliquer('valider',{surfaceId,composants:resultat.components,donnees:resultat.dataModel})
    return resultat.components
  }
  // Même simulation que « Tout accepter », sans écrire de version ou de décision.
  options.apercuModifications=({surfaceId,proposition})=>{
    const p=dossiers.get(surfaceId)
    if(!p||p.proposition!==proposition||p.version!==numero(surfaceId))throw Error('Proposition périmée.')
    if(p.revisionDesign)options.chartes?.verifier(p.revisionDesign)
    const indices=p.operations.map((_,i)=>i).filter(i=>!p.rejetes.includes(i))
    if(indices.length===p.acceptes.length)throw Error('Aucun changement en attente.')
    return {surface:{...p.initial,components:simuler(p,indices)},theme:options.theme}
  }
  function ecarts(avant,apres){
    const anciens=new Map(avant.map(c=>[c.id,c]))
    const changements=[]
    for(const c of apres){
      const initial=anciens.get(c.id)
      anciens.delete(c.id)
      if(!isDeepStrictEqual(c,initial))changements.push({avant:initial,apres:c})
    }
    return changements.concat([...anciens.values()].map(avant=>({avant})))
  }
  outil('composer',{...ref,version:version.optional(),operations:z.array(changement).min(1)},
    'Combiner des opérations en une version. placer déplace autour du repère, repartir ajuste une colonne sur 12 ou égalise la ligne avec 0. Les identifiants des ajouts sont automatiques.',a=>{
      if(a.version!==undefined&&a.version!==numero(a.surfaceId))throw Error('Version périmée.')
      const initial=coeur.lire(a.surfaceId)
      const operations=identifier(a.operations,initial,numero(a.surfaceId))
      const composants=simuler({...a,initial,operations},operations.map((_,i)=>i))
      return coeur.appliquer('remplacer_arbre',{surfaceId:a.surfaceId,composants})
    })
  outil('verifier_modifications',{...ref,version,operations:z.array(changement).min(1)},'Vérifier des opérations sur une copie, sans rien publier ni enregistrer. Rend l’erreur exacte du catalogue en cas de refus.',a=>{
    if(a.version!==numero(a.surfaceId))throw Error('Version périmée.')
    const initial=coeur.lire(a.surfaceId)
    const operations=identifier(a.operations,initial,a.version)
    simuler({...a,initial,operations},operations.map((_,i)=>i))
    return {valide:true}
  })
  outil('proposer_modifications',{...ref,version,prise:z.string().uuid().optional(),operations:z.array(changement).min(1)},'Préparer des changements sans publier. Omettre prise pour votre propre proposition. Ce champ est réservé à la reprise exacte de l’interprétation enregistrée avec enregistrer_interpretation.',a=>{
    if(a.version!==numero(a.surfaceId))throw Error('Version périmée.')
    if(a.prise){
      const p=options.prises.get(a.surfaceId)
      if(p?.interpretation?.revisionDesign)options.chartes?.verifier(p.interpretation.revisionDesign)
      if(p?.prise!==a.prise||!isDeepStrictEqual(a.operations,p.interpretation?.operations))
        throw Error('Interprétation remplacée.')
      if(p.interpretation.revisionDesign)a.revisionDesign=p.interpretation.revisionDesign
    }
    const initial=coeur.lire(a.surfaceId)
    const p={...a,operations:identifier(a.operations,initial,a.version),initial,proposition:randomUUID(),acceptes:[],rejetes:[]}
    p.ecarts=ecarts(initial.components,simuler(p,p.operations.map((_,i)=>i)))
    dossiers.set(a.surfaceId,p)
    return publiciser(p)
  })
  function publiciser({initial,...reste}){return reste}
  outil('appliquer_dictee',{...ref,version,prise:z.string().uuid(),tour:version},
    'Appliquer en une version la dernière interprétation claire de la prise, après validation du lot.',a=>{
      const prise=options.prises.get(a.surfaceId)
      const r=prise?.interpretation
      if(!r||prise.prise!==a.prise||prise.tour!==a.tour||a.version!==r.version||numero(a.surfaceId)!==a.version)
        throw Error('Prise ou page modifiée.')
      if(r.revisionDesign)options.chartes?.verifier(r.revisionDesign)
      if(r.question.trim()||!r.operations.length)throw Error('Précision nécessaire.')
      const initial=coeur.lire(a.surfaceId)
      const operations=identifier(r.operations,initial,a.version)
      const acceptes=operations.map((_,i)=>i)
      const p={...a,initial,operations,acceptes,rejetes:[],proposition:randomUUID(),direct:true}
      const composants=simuler(p,acceptes)
      p.ecarts=ecarts(initial.components,composants)
      if(!p.ecarts.length)return {inchange:true}
      p.version=coeur.appliquer('remplacer_arbre',{surfaceId:a.surfaceId,composants}).numero
      dossiers.set(a.surfaceId,p)
      return publiciser(p)
    })
  outil('lire_proposition',ref,'Lire la proposition courante.',a=>{
    const p=dossiers.get(a.surfaceId)
    return p?publiciser(p):{}
  })
  for(const [nom,description] of Object.entries({
    appliquer_modifications:'Accepter les indices indiqués, à partir de zéro.',
    rejeter_modifications:'Rejeter les indices indiqués.',
    annuler_modifications:'Annuler seulement les opérations indiquées.'})){
    outil(nom,choix,description,a=>{
      const p=dossiers.get(a.surfaceId)
      if(!p||a.proposition!==p.proposition||a.version!==numero(a.surfaceId)||a.version!==p.version)
        throw Error('Proposition périmée.')
      if(p.revisionDesign&&nom==='appliquer_modifications')options.chartes?.verifier(p.revisionDesign)
      const annuler=nom==='annuler_modifications'
      if(new Set(a.indices).size!==a.indices.length||a.indices.some(i=>!p.operations[i]||p.rejetes.includes(i)||p.acceptes.includes(i)!==annuler))
        throw Error('Décision incompatible.')
      if(nom==='rejeter_modifications'){
        p.rejetes.push(...a.indices)
      }else{
        const indices=annuler?p.acceptes.filter(i=>!a.indices.includes(i)):[...p.acceptes,...a.indices]
        const composants=simuler(p,indices)
        const r=coeur.appliquer('remplacer_arbre',{surfaceId:a.surfaceId,composants})
        p.version=r.numero
        p.acceptes=indices
      }
      return publiciser(p)
    })
  }
  return simuler
}
