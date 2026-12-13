import {Icone} from '../editeur/Icone'
import {appeler} from '../rendu/direct'
import {Fenetres} from '../editeur/Fenetres'
import {useState,useCallback,useEffect} from 'react'
import {Gestes} from '../editeur/Gestes'
import type {Catalog} from '@a2ui/web_core'
import '../editeur/atelier.css'

export function Atelier({catalogue,compact=false,discussion=true,ouvrir}:{catalogue:Catalog<any,any>,compact?:boolean,discussion?:boolean,ouvrir?:()=>void}){
  const [dialogue,ecrire]=useState<{role:string,content:string}[]>([])
  const params=new URLSearchParams(location.search)
  const seul=compact||params.has('chat')
  const [surfaceId,surface]=useState(params.get('surface')||'ecran')
  const [cible,viser]=useState<string>()
  const [attente,patienter]=useState(false)
  const [demande,saisir]=useState('')
  const [image,illustrer]=useState(false)
  const [etat,afficher]=useState('')
  const action=useCallback((m:any)=>afficher(m.action?'Action reçue · '+m.action.name:'Erreur de rendu'),[])
  const [selection,selectionner]=useState<string[]>([])
  useEffect(()=>{
    if(!compact)return
    let actif=true
    const lire=()=>appeler('lire_contexte',{surfaceId}).then(r=>{
      if(actif)selectionner(r.selection.map((c:any)=>c.id))
    }).catch(()=>{})
    lire()
    const timer=setInterval(lire,900)
    return ()=>{actif=false;clearInterval(timer)}
  },[surfaceId,compact])
  async function reprendre(voix:boolean){
    try{
      const r=await appeler(voix?'lire_prise':'lire_contexte',{surfaceId})
      const texte=voix?r.transcription?.texte:[...Object.entries(r.remarques).map(([id,t])=>id+' · '+t),...r.dessins.flatMap((n:any,i:number)=>n.version===r.version?n.fil.map((t:string)=>(i+1)+' · '+n.cibles.map((c:any)=>c.id).join(', ')+' · '+t):[])].join('\n')
      if(!texte)throw Error()
      saisir(ancien=>[ancien,texte].filter(Boolean).join('\n'))
      afficher('')
    }catch{afficher(voix?'Aucune dictée disponible.':'Aucune remarque disponible.')}
  }
  async function envoyer(){
    if(!demande.trim()||attente)return
    ouvrir?.()
    patienter(true)
    const suite=[...dialogue,{role:'user',content:demande}]
    ecrire(suite)
    saisir('')
    try{
      const rep=await fetch('/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({demande,surfaceId,cible,image,historique:dialogue.slice(-6)})})
      const {texte,vision,planche,controleVisuel,simulation,modele,modifie,version}=await rep.json()
      const details=[vision&&'Capture de la maquette',planche&&'Planche',controleVisuel&&'Capture après modification'].filter(Boolean).join(' · ')||'Sans image'
      ecrire([...suite,{role:'assistant',content:(simulation?'Simulation':modele)+' · '+(modifie?'Version '+version:'Aucun changement appliqué')+' · '+details+'\nRéponse du modèle ou du serveur · '+texte}])
    }catch{afficher('Conversation indisponible.')}
    finally{patienter(false)}
  }
  return <div className={seul?"atelier seule":"atelier"}>
    {seul&&discussion&&<div>{!compact&&<Fenetres surface={surfaceId}/>}
      <div className="outils">
        <button disabled={attente} onClick={()=>reprendre(true)}>Insérer la dictée</button>
        <button disabled={attente} onClick={()=>reprendre(false)}>Insérer les remarques</button>
        <output>{etat}</output>
      </div></div>}
    <aside className="conversation">
      {!compact&&<header><b>A2DSFR · {surfaceId}</b><small>Atelier non officiel · Services de l’État</small></header>}
      <section hidden={!discussion} aria-live="polite">
        {!compact&&!dialogue.length&&<><h2>Quel écran créer ?</h2><p>Décrivez son contenu, puis précisez les changements souhaités.</p></>}
        {dialogue.map((m,i)=><p key={i} className={m.role}>{m.content}</p>)}
        {attente&&<p>Réponse en cours…</p>}
      </section>
      <form onSubmit={e=>{e.preventDefault();envoyer()}}>
        {compact&&!!selection.length&&<small> Sélection · {selection.join(', ')}</small>}
        <label hidden={!discussion&&!image}><input type="checkbox"  checked={image} onChange={e=>illustrer(e.target.checked)}/> Joindre la planche {cible&&' · Cible '+cible}</label>
        <textarea required aria-label="Demande" placeholder={compact?'Votre demande…':'Décrire un écran ou une retouche…'} value={demande} onChange={e=>saisir(e.target.value)}/>
        <button aria-label="Envoyer" title="Envoyer" disabled={attente}>{compact?<Icone nom="Envoyer"/>:"Envoyer"}</button>
      </form>
    </aside>
    {!seul&&<div className="apercu"><header>Surface en direct <small>{etat}</small><Fenetres surface={surfaceId}/></header>
      <Gestes catalogue={catalogue} action={action} afficher={afficher} cible={cible} viser={viser} surfaceId={surfaceId} surface={s=>{surface(s);ecrire([]);saisir('')}} demander={saisir}/>
    </div>}
  </div>
}
