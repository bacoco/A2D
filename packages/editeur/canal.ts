import {useEffect,useRef} from 'react'

// L'aperçu et la télécommande sont deux onglets de la même origine : ils se parlent sans passer par le serveur.
export type Message={type:'esquisse',page:string}|{type:'ajouter'}|{type:'survol',id?:string}
const canal=typeof BroadcastChannel==='function'?new BroadcastChannel('shape-atelier'):undefined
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
