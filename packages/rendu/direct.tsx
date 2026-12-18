import {adresse} from '../adresse'
import {useEffect,useState,useRef} from 'react'
import {creerMoteur} from './moteur'
import {Surfaces} from './Surfaces'
import type {Catalog} from '@a2ui/web_core'

// Les outils passent par /outil (MCP, sans modèle) ; transcription, interprétation et plans par /llm, le module qui appelle le modèle.
export class ErreurOutil extends Error{
  constructor(readonly statut:number){super('Outil indisponible')}
}
// Les deux volets consultent souvent les mêmes informations. Une courte file
// commune regroupe ces lectures et garde une connexion libre pour les clics.
const lectures=new Set(['lire_projet','lire_contexte','versions','lire_surface','lire_proposition','decrire_composant','lire_commentaires_partages','lire_destination_image'])
type EnAttente={cle:string,ok:(r:any)=>void,refus:(e:unknown)=>void}
type Hote=Window&{lecturesShape?:EnAttente[]}
async function envoyer(route:string,body:string,keepalive=false,priority:RequestPriority='auto'){
  const rep=await fetch(adresse(route),{keepalive,priority,method:'POST',headers:{'Content-Type':'application/json'},body})
  if(!rep.ok)throw new ErreurOutil(rep.status)
  return rep.json()
}
async function vider(hote:Hote){
  const lot=hote.lecturesShape?.splice(0)??[]
  if(!lot.length)return
  const cles=[...new Set(lot.map(a=>a.cle))]
  try{
    const liste=cles.length===1?[await envoyer('/outil',cles[0])]:await envoyer('/lectures','['+cles.join(',')+']')
    for(const a of lot)a.ok(liste[cles.indexOf(a.cle)])
  }catch(e){for(const a of lot)a.refus(e)}
}
function demander(name:string,args:object,route:string):Promise<any>{
  const cle=JSON.stringify({name,arguments:args})
  if(window.frameElement?.matches('iframe[title="Maquette"],iframe[title="Télécommande"]')){
    const hote=window.parent as Hote
    if(route==='/outil'&&lectures.has(name)&&cle.length<1500){
      const file=hote.lecturesShape??=[]
      return new Promise((ok,refus)=>{
        if(!file.length)hote.setTimeout(()=>void vider(hote),35)
        file.push({cle,ok,refus})
        if(file.length===16)void vider(hote)
      })
    }
    if(!['signaler_telecommande','lire_canevas'].includes(name))void vider(hote)
  }
  return envoyer(route,cle,name==='abandonner_prise',['piloter_page','lire_canevas','placer_page'].includes(name)?'high':'auto')
}
export async function appeler(name:string,args:object,route:'/outil'|'/llm'='/outil'){
  const r=await demander(name,args,route)
  if(r.isError){
    let message
    try{message=JSON.parse(r.content[0].text).erreur?.message}catch{}
    throw Error(typeof message==='string'&&!/[{}]/.test(message)?message:'Outil indisponible')
  }
  return JSON.parse(r.content[0].text)
}
export function Direct({catalogue,capture,reperes=false,action,maj}:{catalogue:Catalog<any,any>,capture?:string|null,reperes?:boolean,action?:(a:any)=>void,maj?:()=>void}){
  const zone=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const racine=zone.current!
    function numeroter(){
      racine.querySelectorAll<HTMLElement>('[data-noeud]').forEach((el,i)=>el.dataset.numero=String(i+1))
    }
    const suivi=new MutationObserver(numeroter)
    suivi.observe(racine,{childList:true,subtree:true})
    numeroter()
    return ()=>suivi.disconnect()
  },[])
  const [moteur,setMoteur]=useState<ReturnType<typeof creerMoteur>>()
  const [erreurEssai,signalerEssai]=useState('')
  useEffect(()=>{
    const essai=new URLSearchParams(location.search).get('essai')
    if(essai&&capture){
      let ouvert=true
      signalerEssai('')
      appeler('apercu_variante',{id:essai},'/llm').then(surface=>{
        if(!ouvert)return
        if(surface.surfaceId!==capture)throw Error('Aperçu indisponible.')
        const local=creerMoteur([catalogue],()=>{})
        local.processMessages({version:'1.0',createSurface:surface})
        setMoteur(local)
      }).catch(e=>{if(ouvert)signalerEssai(e instanceof ErreurOutil&&e.statut===401?'Votre connexion a expiré.':'Aperçu indisponible. Relancez la comparaison.' )})
      return ()=>{ouvert=false}
    }
    const flux=new EventSource(adresse('/flux'))
    let actif:ReturnType<typeof creerMoteur>
    flux.onopen=()=>{
      actif=creerMoteur([catalogue],m=>{
        if(m.action||m.error)appeler(m.action?'a2ui_action':'a2ui_error',m.action??m.error).then(()=>action?.(m)).catch(console.error)
      })
      setMoteur(actif)
    }
    flux.onmessage=e=>{
      for(const m of JSON.parse(e.data)){
        const contenu=m.createSurface??m.updateComponents??m.updateDataModel??m.deleteSurface
        if(!capture||contenu.surfaceId===capture)actif.processMessages(m)
      }
      maj?.()
    }
    return ()=>flux.close()
  },[catalogue,capture,action,maj])
  return <div ref={zone} className={reperes?'reperes':''}>{erreurEssai?<p role="alert">{erreurEssai}</p>:moteur&&<Surfaces processor={moteur}/>}</div>
}
