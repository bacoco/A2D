import {useEffect,useState} from 'react'
import {appeler} from '../rendu/direct'

export function Decisions({surfaceId}:{surfaceId:string}){
  const [p,montrer]=useState<any>()
  const [erreur,signaler]=useState('')
  useEffect(()=>{
    let actif=true
    async function lire(){
      try{
        const r=await appeler('lire_proposition',{surfaceId})
        if(actif)montrer(r)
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
    }catch(e){signaler(String(e))}
  }
  return <section className="decisions">
    <strong>Proposition · version {p.version}</strong>
    <details><summary>Comparer avant et après le lot entier</summary>
      {p.ecarts.map(({avant,apres}:any)=><div key={avant.id}><del>{JSON.stringify(avant)}</del> → <ins>{JSON.stringify(apres)}</ins></div>)}
    </details>
    {p.operations.map((op:any,i:number)=><div className="outils" key={i}>
      <code>{JSON.stringify(op)}</code>
      {p.acceptes.includes(i)?<button onClick={()=>decider('annuler',[i])}>Annuler ce changement</button>:
        p.rejetes.includes(i)?'Rejeté':<>
        <button onClick={()=>decider('appliquer',[i])}>Accepter</button>
        <button onClick={()=>decider('rejeter',[i])}>Rejeter</button></>}
    </div>)}
    {!!restants.length&&<div className="outils">
      <button onClick={()=>decider('appliquer',restants)}>Tout accepter</button>
      <button onClick={()=>decider('rejeter',restants)}>Tout rejeter</button>
    </div>}
    <output>{erreur}</output>
  </section>
}
