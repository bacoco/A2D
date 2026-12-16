import {useEffect,useState} from 'react'
import {tr} from './langue'
import type {MiseEnForme} from './projet'

// La mise en forme d'une page dure de une à quatre minutes : la maquette et la télécommande montrent où elle en est.
export function SuiviMiseEnForme({etat,flottant}:{etat?:MiseEnForme|null,flottant?:boolean}){
  const [maintenant,battre]=useState(Date.now())
  useEffect(()=>{if(!etat)return;const t=setInterval(()=>battre(Date.now()),1000);return ()=>clearInterval(t)},[etat])
  // shortcut: un état de plus de 20 minutes vient d'un serveur arrêté en cours de route ; il est ignoré plutôt que nettoyé.
  if(!etat||maintenant-etat.debut>20*60e3)return null
  const s=Math.max(0,Math.floor((maintenant-etat.debut)/1000))
  return <div className="suivi-forme" data-flottant={flottant||undefined} role="status">
    <span className="point" aria-hidden="true"/>
    <span className="suivi-forme-texte">
      <b>{tr('Mise en forme de « '+etat.nom+' »','Designing “'+etat.nom+'”')}{etat.total>1&&' · '+etat.rang+'/'+etat.total}</b>
      <span>{etat.etape} · {Math.floor(s/60)}:{String(s%60).padStart(2,'0')}</span>
      <small>{tr('Une à quatre minutes par page. Si vous modifiez la page entre-temps, votre version est gardée.','One to four minutes per page. If you edit the page meanwhile, your version is kept.')}</small>
    </span>
  </div>
}
