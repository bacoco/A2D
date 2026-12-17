import {Inspecteur} from './Inspecteur'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {appeler} from '../rendu/direct'
import type {Projet} from './projet'
import './retouche.css'

type Rendu={texte:string,rayon:string,png:string}
type Detail={page:string,id:string,avant:Rendu,apres:Rendu,destination?:string,personnalise:boolean}
function Exemple({titre,rendu}:{titre:string,rendu:Rendu}){
  return <figure><figcaption>{titre} · arrondi de {rendu.rayon}</figcaption>
    <div><img src={'data:image/png;base64,'+rendu.png} alt={rendu.texte}/></div>
  </figure>
}

export function Retouche({projet}:{projet:Projet}){
  const {retouche,active,pages}=projet.etat
  const modal=useRef<HTMLDialogElement>(null)
  const [detail,lire]=useState<Detail>()
  const [erreur,dire]=useState('')
  const [attente,patienter]=useState(false)
  const proposition=retouche?.proposition
  useEffect(()=>{
    if(!proposition)return
    let vivant=true
    modal.current?.showModal()
    appeler('lire_retouche',{proposition}).then(d=>{if(vivant)lire(d)}).catch(e=>{if(vivant)dire(e.message)})
    return ()=>{vivant=false}
  },[proposition])
  async function agir(decision:'accepter'|'rejeter'|'annuler'){
    if(attente)return
    patienter(true)
    try{
      if(decision==='annuler')await appeler('annuler_retouche',{proposition:retouche?.annulation})
      else await appeler('decider_retouche',{decision,proposition})
      await projet.piloter()
    }catch(e){dire((e as Error).message)}finally{patienter(false)}
  }
  if(!proposition)return retouche?.annulation?<div className="retouche-annuler">
    <button disabled={attente||!!erreur} onClick={()=>void agir('annuler')}>Annuler la retouche du bouton</button>
    {erreur&&<small role="alert">{erreur}</small>}
  </div>:null
  return createPortal(<dialog className="retouche" ref={modal} aria-labelledby="titre-retouche" onCancel={e=>{e.preventDefault();void agir('rejeter')}}>
    <small>{pages.find(p=>p.id===active)?.nom}</small>
    <h2 id="titre-retouche">Modifier ce bouton ?</h2>
    {detail?<><Exemple titre="Actuel" rendu={detail.avant}/><Exemple titre="Proposition" rendu={detail.apres}/>
      {detail.destination&&<p>Le bouton ouvrira toujours <strong>{pages.find(p=>p.id===detail.destination)?.nom??detail.destination}</strong>.</p>}
      <Inspecteur key={proposition} surfaceId={detail.page} id={detail.id} proposition={proposition}/>
      {detail.personnalise&&<p>L’arrondi active le mode personnalisé pour ce projet.</p>}
    </>:!erreur&&<p role="status">Chargement de l’aperçu…</p>}
    {erreur&&<p role="alert">{erreur}</p>}
    <footer><button disabled={attente} onClick={()=>void agir('rejeter')}>{erreur?'Fermer':'Rejeter'}</button>
      <button disabled={attente||!detail||!!erreur} onClick={()=>void agir('accepter')}>Appliquer</button></footer>
  </dialog>,document.body)
}
