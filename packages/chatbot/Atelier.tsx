import {Fenetres} from '../editeur/Fenetres'
import {useState,useCallback} from 'react'
import {Gestes} from '../editeur/Gestes'
import type {Catalog} from '@a2ui/web_core'
import '../editeur/atelier.css'

export function Atelier({catalogue}:{catalogue:Catalog<any,any>}){
  const [dialogue,ecrire]=useState<{role:string,content:string}[]>([])
  const params=new URLSearchParams(location.search)
  const seul=params.has('chat')
  const [surfaceId,surface]=useState(params.get('surface')||'ecran')
  const [cible,viser]=useState<string>()
  const [attente,patienter]=useState(false)
  const [demande,saisir]=useState('')
  const [image,illustrer]=useState(false)
  const [etat,afficher]=useState('')
  const action=useCallback((m:any)=>afficher(m.action?'Action reçue · '+m.action.name:'Erreur de rendu'),[])
  async function envoyer(){
    if(!demande.trim()||attente)return
    patienter(true)
    const suite=[...dialogue,{role:'user',content:demande}]
    ecrire(suite)
    saisir('')
    try{
      const rep=await fetch('/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({demande,surfaceId,cible,image,historique:dialogue.slice(-6)})})
      const {texte,bilan,simulation,modele,modifie,version}=await rep.json()
      const details=bilan.map((b:any)=>b.name+(b.refus?' (refusé) '+(b.detail??''):'')).join(' · ')
      ecrire([...suite,{role:'assistant',content:(simulation?'Simulation':modele)+' · '+(modifie?'Version '+version:'Aucun changement appliqué')+' · '+details+'\nRéponse du modèle ou du serveur · '+texte}])
    }catch{afficher('Conversation indisponible.')}
    finally{patienter(false)}
  }
  return <div className={seul?"atelier seule":"atelier"}>
    {seul&&<Fenetres surface={surfaceId}/>}
    <aside className="conversation">
      <header><b>A2DSFR · {surfaceId}</b><small>Atelier non officiel · Services de l’État</small></header>
      <section aria-live="polite">
        {!dialogue.length&&<><h2>Quel écran créer ?</h2><p>Décrivez son contenu, puis précisez les changements souhaités.</p></>}
        {dialogue.map((m,i)=><p key={i} className={m.role}>{m.content}</p>)}
        {attente&&<p>Réponse en cours…</p>}
      </section>
      <form onSubmit={e=>{e.preventDefault();envoyer()}}>
        <label><input type="checkbox" checked={image} onChange={e=>illustrer(e.target.checked)}/> Joindre la planche {cible&&' · Cible '+cible}</label>
        <textarea required aria-label="Demande" placeholder="Décrire un écran ou une retouche…" value={demande} onChange={e=>saisir(e.target.value)}/>
        <button disabled={attente}>Envoyer</button>
      </form>
    </aside>
    {!seul&&<div className="apercu"><header>Surface en direct <small>{etat}</small><Fenetres surface={surfaceId}/></header>
      <Gestes catalogue={catalogue} action={action} afficher={afficher} cible={cible} viser={viser} surfaceId={surfaceId} surface={s=>{surface(s);ecrire([]);saisir('')}} demander={saisir}/>
    </div>}
  </div>
}
