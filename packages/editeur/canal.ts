import {canalLocal} from '../adresse'
import {useEffect,useRef} from 'react'

// L'aperçu et la télécommande sont deux onglets de la même origine : ils se parlent sans passer par le serveur.
// « apercu » : l'aperçu signale qu'il est ouvert, toutes les deux secondes.
export type Message={type:'esquisse'|'effacement',page:string}|{type:'dessiner'}|{type:'ajouter'}|{type:'survol',id?:string}|{type:'apercu'}
const canal=typeof BroadcastChannel==='function'?new BroadcastChannel(canalLocal('shape-atelier')):undefined
export const diffuser=(m:Message)=>canal?.postMessage(m)
export function useCanal(recevoir:(m:Message)=>void){
  const dernier=useRef(recevoir)
  dernier.current=recevoir
  useEffect(()=>{
    if(!canal)return
    const f=(e:MessageEvent<Message>)=>dernier.current(e.data)
    canal.addEventListener('message',f)
    return ()=>canal.removeEventListener('message',f)
  },[])
}
