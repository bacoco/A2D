import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {appeler} from '../rendu/direct'
import './illustration.css'

type Destination={adresse:string,modele:string}
type Proposition={proposition:string,image:string,modele:string,description:string,alternative:string,format:string}
export function Illustration({surfaceId,id,alternativeInitiale,fermer,applique}:{surfaceId:string,id:string,alternativeInitiale:string,fermer:()=>void,applique:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [destination,voir]=useState<Destination|null>()
  const [adresse,saisirAdresse]=useState(''),[modele,saisirModele]=useState('')
  const [description,saisir]=useState(''),[alternative,alt]=useState(alternativeInitiale),[format,choisirFormat]=useState('carre')
  const [proposition,montrer]=useState<Proposition>()
  const [attente,patienter]=useState(''),[erreur,dire]=useState('')
  useEffect(()=>{
    dialog.current?.showModal()
    appeler('lire_destination_image',{},'/llm').then(r=>{voir(r);saisirAdresse(r?.adresse??'');saisirModele(r?.modele??'')}).catch(e=>dire(e.message))
  },[])
  async function agir(nom:string,f:()=>Promise<void>){patienter(nom);dire('');try{await f()}catch(e){dire(e instanceof Error?e.message:String(e))}finally{patienter('')}}
  async function rejeter(){if(proposition){await appeler('decider_image',{proposition:proposition.proposition,decision:'rejeter'},'/llm');montrer(undefined)}}
  return createPortal(<dialog className="illustration-dialog" ref={dialog} aria-label="Générer une illustration" onCancel={e=>{e.preventDefault();if(!attente)void agir('Fermeture…',async()=>{await rejeter();fermer()})}}>
    <h2>Générer une illustration</h2>
    <fieldset disabled={!!attente}>
      <p>{destination?`${destination.adresse} · ${destination.modele||'Modèle automatique'}`:'Destination image à configurer.'}</p>
      <details open={!destination}><summary>Destination pour cette session</summary>
        <label>URL du service<input type="url" value={adresse} onChange={e=>saisirAdresse(e.target.value)}/></label>
        <label>Modèle<input value={modele} onChange={e=>saisirModele(e.target.value)}/></label>
        <small>La configuration de démarrage provient du .env. Une autre destination utilise uniquement ses accès disponibles.</small>
        <button disabled={!adresse||!modele} onClick={()=>void agir('Destination…',async()=>{voir(await appeler('choisir_destination_image',{adresse,modele},'/llm'));await rejeter()})}>Choisir cette destination</button>
      </details>
      <label>Description de l’illustration<textarea rows={3} value={description} onChange={e=>saisir(e.target.value)} maxLength={2000}/></label>
      <label>Alternative textuelle<input value={alternative} onChange={e=>alt(e.target.value)} maxLength={500}/></label>
      <label>Format<select value={format} onChange={e=>choisirFormat(e.target.value)}><option value="carre">Carré</option><option value="paysage">Paysage</option><option value="portrait">Portrait</option></select></label>
      <button disabled={!destination||!description.trim()||!alternative.trim()} onClick={()=>void agir('Génération de l’image…',async()=>{await rejeter();montrer({...await appeler('proposer_image',{surfaceId,id,description,alternative,format},'/llm'),description,alternative,format})})}>{proposition?'Réessayer':'Générer'}</button>
      {proposition&&<><img alt="Aperçu de l’illustration proposée" src={proposition.image}/><button className="primaire" disabled={proposition.description!==description||proposition.alternative!==alternative||proposition.format!==format} onClick={()=>void agir('Application…',async()=>{await appeler('decider_image',{proposition:proposition.proposition,decision:'appliquer'},'/llm');applique();fermer()})}>Accepter l’illustration</button></>}
      <button onClick={()=>void agir('Annulation…',async()=>{await rejeter();fermer()})}>Annuler</button>
    </fieldset>
    {(erreur||attente)&&<p role={erreur?'alert':'status'}>{erreur||attente}</p>}
  </dialog>,document.body)
}

export function ReglagesImage({choisi}:{choisi:(d:Destination)=>void}){
  const [adresse,saisirAdresse]=useState(''),[modele,saisirModele]=useState(''),[message,dire]=useState(''),[attente,patienter]=useState(false)
  useEffect(()=>{appeler('lire_destination_image',{},'/llm').then(r=>{saisirAdresse(r?.adresse??'');saisirModele(r?.modele??'')}).catch(()=>{})},[])
  return <details className="choix-modele"><summary>Service d'images</summary>
    <label>URL du service<input type="url" value={adresse} onChange={e=>saisirAdresse(e.target.value)}/></label>
    <label>Modèle<input value={modele} onChange={e=>saisirModele(e.target.value)}/></label>
    <button disabled={attente||!adresse||!modele} onClick={async()=>{patienter(true);dire('');try{const d=await appeler('choisir_destination_image',{adresse,modele},'/llm');choisi(d);dire('Destination active pour cette session.')}catch(e){dire(e instanceof Error?e.message:String(e))}finally{patienter(false)}}}>Choisir le service</button>
    <small>Les réglages au démarrage restent ceux du .env.</small>{message&&<p role="status">{message}</p>}
  </details>
}
