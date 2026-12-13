import {Signature} from './Icone'
import {Fenetres} from './Fenetres'
import {useCallback,useState} from 'react'
import type {Catalog} from '@a2ui/web_core'
import {Gestes} from './Gestes'
import './atelier.css'

export function Editeur({catalogue}:{catalogue:Catalog<any,any>}){
  const [surfaceId,surface]=useState(new URLSearchParams(location.search).get('surface')||'ecran')
  const [cible,viser]=useState<string>()
  const [etat,afficher]=useState('')
  const action=useCallback((m:any)=>afficher(m.action?'Action reçue · '+m.action.name:'Erreur de rendu'),[])
  return <div className="apercu">
    <header><b><Signature/> A2DSFR <span className="chemin">{surfaceId}</span></b><small role="status">{etat}</small><Fenetres surface={surfaceId}/></header>
    <Gestes {...{catalogue,action,afficher,cible,viser,surfaceId,surface}} demander={afficher}/>
  </div>
}
