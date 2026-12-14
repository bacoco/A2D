import {couple,useProjet} from './projet'
import {Signature} from './Icone'
import {Fenetres,ouvrir} from './Fenetres'
import {useCallback,useState,useEffect} from 'react'
import type {Catalog} from '@a2ui/web_core'
import {Gestes} from './Gestes'
import './atelier.css'

export function Editeur({catalogue}:{catalogue:Catalog<any,any>}){
  const [surfaceId,surface]=useState(new URLSearchParams(location.search).get('surface')||'ecran')
  const [cible,viser]=useState<string>()
  const [etat,afficher]=useState('')
  const action=useCallback((m:any)=>afficher(m.action?'Action reçue · '+m.action.name:'Erreur de rendu'),[])
  const projet=useProjet()
  useEffect(()=>{
    if(!couple)return
    const lancer=()=>ouvrir('voix',surfaceId)
    window.addEventListener('ouvrir-telecommande',lancer)
    return ()=>window.removeEventListener('ouvrir-telecommande',lancer)
  },[surfaceId])
  if(couple)return <div className="apercu prototype">
    <Gestes key={projet.etat.active+':'+projet.etat.session} projet={projet} surfaceId={projet.etat.active} {...{catalogue,action,cible,viser,surface}} afficher={projet.dire} demander={afficher}/>
  </div>
  return <div className="apercu">
    <header><b><Signature/> Shape <span className="chemin">{surfaceId}</span></b><small role="status">{etat}</small><Fenetres surface={surfaceId}/></header>
    <Gestes {...{catalogue,action,afficher,cible,viser,surfaceId,surface}} demander={afficher}/>
  </div>
}
