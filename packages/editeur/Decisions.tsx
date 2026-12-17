import {Inspecteur} from './Inspecteur'
import {useEffect,useState} from 'react'
import {appeler} from '../rendu/direct'

function valeur(v:unknown):string{
  if(v==null)return 'par défaut'
  if(typeof v==='boolean')return v?'oui':'non'
  if(typeof v==='object')return Object.values(v).map(valeur).join(', ')
  return String(v)
}

export function Decisions({surfaceId}:{surfaceId:string}){
  const [p,montrer]=useState<any>()
  const [erreur,signaler]=useState('')
  useEffect(()=>{
    let actif=true
    async function lire(){
      try{
        const r=await appeler('lire_proposition',{surfaceId})
        const version=r.proposition?(await appeler('versions',{surfaceId})).at(-1)?.numero:undefined
        if(actif)montrer(r.version===version?r:undefined)
      }catch{if(actif)signaler('Lecture des propositions impossible.')}
    }
    lire()
    const timer=setInterval(lire,1200)
    return ()=>{actif=false;clearInterval(timer)}
  },[surfaceId])
  if(!p?.proposition||p.surfaceId!==surfaceId)return null
  const restants=p.operations.map((_:unknown,i:number)=>i).filter((i:number)=>!p.acceptes.includes(i)&&!p.rejetes.includes(i))
  async function decider(nom:string,indices:number[]){
    try{
      montrer(await appeler(nom+'_modifications',{surfaceId,version:p.version,proposition:p.proposition,indices}))
      signaler('')
    }catch{
      signaler(indices.length===1&&p.operations.length>1
        ? 'Modification refusée. Vérifiez la version ou traitez ensemble les changements liés.'
        : 'Modification refusée. Vérifiez la version et les propriétés proposées.')
    }
  }
  if(p.direct&&!p.acceptes.length)return null
  return <section className="decisions">
    <strong>{p.direct?'Modifications vocales':'Proposition'}</strong>
    {!p.direct&&<details><summary>Comparer avant et après le lot entier</summary>
      {p.ecarts.map(({avant,apres}:any)=>!apres?<p key={avant.id}>Retrait de {avant.component} · {avant.id}</p>:!avant?<p key={apres.id}>Ajout de {apres.component}</p>:<div key={avant.id}>{avant.id}
        {Object.keys({...avant,...apres}).filter(k=>JSON.stringify(avant[k])!==JSON.stringify(apres[k])).map(k=>
          <p key={k}>{k} · <del>{valeur(avant[k])}</del> → <ins>{valeur(apres[k])}</ins></p>)}
      </div>)}
    </details>}
    {p.operations.map((op:any,i:number)=>p.direct&&!p.acceptes.includes(i)?null:<div className="outils" key={i}>
      <span>{op.operation==='placer'?op.id+' · '+op.cote+' · '+op.repere:
        op.operation==='repartir'?op.id+' · '+(op.largeur?op.largeur+'/12':'Répartition égale'):
        op.operation==='retirer_composant'?'Retrait · '+op.id:
        op.operation==='ajouter_composant'?'Ajout · '+op.component:op.id+' · '+(op.operation==='retoucher'?Object.entries(op.proprietes).map(([k,v])=>k+' → '+valeur(v)).join(', '):
        'déplacement dans '+op.parent+' au rang '+(op.position+1))}</span>
      {p.acceptes.includes(i)?<button onClick={()=>decider('annuler',[i])}>Annuler ce changement</button>:
        p.rejetes.includes(i)?'Rejeté':<>
        {op.id&&!['retirer_composant','ajouter_composant'].includes(op.operation)&&<Inspecteur key={p.proposition} surfaceId={surfaceId} id={op.id} proposition={p.proposition}/>}
        <button onClick={()=>decider('appliquer',[i])}>Accepter</button>
        <button onClick={()=>decider('rejeter',[i])}>Rejeter</button></>}
    </div>)}
    {!p.direct&&!!restants.length&&<div className="outils">
      <button onClick={()=>decider('appliquer',restants)}>Tout accepter</button>
      <button onClick={()=>decider('rejeter',restants)}>Tout rejeter</button>
    </div>}
    {p.acceptes.length>1&&<button className="annuler-lot" onClick={()=>decider('annuler',p.acceptes)}>Annuler tous les changements acceptés</button>}
    <output>{erreur}</output>
  </section>
}
