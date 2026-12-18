import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import type {Projet} from './projet'
import './guidage.css'

type Option={id:string,nom:string,destination:string}
export function Guidage({projet}:{projet:Projet}){
  const {active,revision}=projet.etat
  const [ouvert,ouvrir]=useState(false),[question,saisir]=useState(''),[cible,indiquer]=useState<Option>()
  const [options,proposer]=useState<Option[]>([]),[message,dire]=useState(''),[attente,patienter]=useState(false),[parole,parler]=useState(false),[ouverture,ouvrirMicro]=useState(false)
  const autorisation=useRef(false)
  const prise=useRef<{rec:MediaRecorder,flux:MediaStream,timer:number}|undefined>(undefined)
  const vivant=useRef(true),revisionCourante=useRef(revision),pageCourante=useRef(active)
  revisionCourante.current=revision;pageCourante.current=active
  useEffect(()=>{vivant.current=true;return ()=>{vivant.current=false;if(prise.current){clearTimeout(prise.current.timer);prise.current.flux.getTracks().forEach(t=>t.stop());prise.current=undefined}}},[])
  useEffect(()=>{indiquer(undefined);proposer([]);dire('')},[active,revision])
  useEffect(()=>{
    if(!cible)return
    const zone=document.querySelector(`[data-surface="${CSS.escape(active)}"]`)
    const noeud=zone?.querySelector(`[data-noeud="${CSS.escape(cible.id)}"]`)
    const el=zone?.querySelector(`[data-enfant="${CSS.escape(cible.id)}"]`)??noeud?.querySelector('button,a,input,select,textarea,[role=button]')??noeud
    if(!el||!el.getClientRects().length||getComputedStyle(el).visibility!=='visible'||el.closest(':disabled,[aria-disabled=true]')){indiquer(undefined);dire('Le contrôle n’est pas visible. Ouvrez-le sur la page ou choisissez une autre action.');return}
    el.classList.add('repere-guidage');el.scrollIntoView({block:'nearest',behavior:'smooth'})
    const texte=el.textContent
    const observer=new MutationObserver(()=>{if(!el.isConnected||el.textContent!==texte){indiquer(undefined);dire('Le contrôle a changé. Demandez de nouveau de l’aide.')}})
    if(zone)observer.observe(zone,{childList:true,subtree:true,characterData:true})
    const suivre=(e:Event)=>{if(e.target instanceof Node&&el.contains(e.target)){observer.disconnect();indiquer(undefined);dire('')}}
    document.addEventListener('click',suivre,true)
    return ()=>{document.removeEventListener('click',suivre,true);observer.disconnect();el.classList.remove('repere-guidage')}
  },[cible,active])
  async function demander(){
    patienter(true);dire('');indiquer(undefined);proposer([])
    try{
      const c=await appeler('lire_contexte',{surfaceId:active})
      const r=await appeler('guider_page',{surfaceId:active,revision,version:c.version,question},'/llm')
      if(!vivant.current)return
      if(revisionCourante.current!==revision||pageCourante.current!==r.surfaceId){dire('La page a changé. Demandez de nouveau de l’aide.');return}
      proposer(r.options);indiquer(r.cible)
      if(!r.cible)dire(r.options.length?'Choisissez le contrôle à repérer.':'Aucune interaction liée sur cette page.')
    }catch(e){if(vivant.current)dire(e instanceof Error?e.message:String(e))}finally{if(vivant.current)patienter(false)}
  }
  async function dicter(){
    if(prise.current){if(prise.current.rec.state==='recording')prise.current.rec.stop();return}
    if(autorisation.current)return
    autorisation.current=true;ouvrirMicro(true);dire('');parler(true)
    try{
      const type=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))
      if(!type)throw Error('Capture audio indisponible.')
      const flux=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!vivant.current){flux.getTracks().forEach(t=>t.stop());return}
      let rec:MediaRecorder
      try{rec=new MediaRecorder(flux,{mimeType:type,audioBitsPerSecond:16000})}catch(e){flux.getTracks().forEach(t=>t.stop());throw e}
      const octets:Blob[]=[];let timer:number|undefined
      rec.ondataavailable=e=>{if(e.data.size)octets.push(e.data)}
      rec.onstop=()=>{
        clearTimeout(timer);flux.getTracks().forEach(t=>t.stop());if(prise.current?.rec===rec)prise.current=undefined
        if(!vivant.current)return
        parler(false);patienter(true)
        const fichier=new Blob(octets,{type}),lecteur=new FileReader()
        if(!fichier.size||fichier.size>135000){dire('Question trop longue. Réessayez en quelques secondes.');patienter(false);return}
        lecteur.onload=()=>void appeler('transcrire_guidage',{data:String(lecteur.result).split(',')[1],type},'/llm').then(r=>{if(vivant.current)saisir(r.texte??'')}).catch(e=>{if(vivant.current)dire(e.message)}).finally(()=>{if(vivant.current)patienter(false)})
        lecteur.onerror=()=>{if(vivant.current){dire('Lecture audio impossible.');patienter(false)}}
        lecteur.readAsDataURL(fichier)
      }
      rec.onerror=()=>{rec.onstop=null;flux.getTracks().forEach(t=>t.stop());clearTimeout(timer);if(prise.current?.rec===rec)prise.current=undefined;if(vivant.current){parler(false);dire('Enregistrement audio interrompu.')}}
      try{rec.start()}catch(e){flux.getTracks().forEach(t=>t.stop());throw e}
      timer=window.setTimeout(()=>{if(rec.state==='recording')rec.stop()},10000);prise.current={rec,flux,timer}
    }catch(e){if(vivant.current){parler(false);dire(e instanceof Error?e.message:String(e))}}finally{autorisation.current=false;if(vivant.current)ouvrirMicro(false)}
  }
  return <aside className="guidage-commandes" aria-label="Aide au parcours">
    <button aria-expanded={ouvert} disabled={parole||attente} onClick={()=>{ouvrir(v=>!v);indiquer(undefined)}}>Guide</button>
    {ouvert&&<>
      <label>Où souhaitez-vous aller ?<input value={question} onChange={e=>saisir(e.target.value)} maxLength={1000} placeholder="Où choisir une séance ?"/></label>
      <button disabled={attente||parole||!question.trim()} onClick={()=>void demander()}>Montrer</button>
      <button disabled={attente||ouverture} onClick={()=>void dicter()}>{parole?'Terminer la question orale':'Dicter la question'}</button>
      {cible&&<p role="status">{cible.nom} · {cible.destination}. Cliquez sur le contrôle repéré pour poursuivre.</p>}
      {!cible&&options.map(c=><button key={c.id} onClick={()=>indiquer(c)}>{c.nom} · {c.destination}</button>)}
      {(message||attente)&&<p role="status">{message||'Recherche du contrôle…'}</p>}
    </>}
  </aside>
}
