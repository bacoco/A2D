import {useEffect,useRef} from 'react'
import {flushSync} from 'react-dom'
import {adresse} from '../adresse'
import {appeler} from '../rendu/direct'
import {couple} from './projet'

type Commande={action:string,etape?:number,texte?:string,debut?:number}
export function usePilotageParcours(executer:(ordre:Commande)=>unknown){
  const courant=useRef(executer)
  courant.current=executer
  useEffect(()=>{
    if(!couple)return
    const canal=new EventSource(adresse('/enregistrement'))
    let fenetre:string
    canal.onmessage=e=>{
      const {id,fenetre:connexion,...ordre}=JSON.parse(e.data)
      if(!id){fenetre=connexion;return}
      let resultat,erreur
      try{flushSync(()=>{resultat=courant.current(ordre)})}
      catch(e){erreur=e instanceof Error?e.message:'Commande indisponible.'}
      void appeler('confirmer_enregistrement',{fenetre,id,resultat,erreur}).catch(()=>{})
    }
    return ()=>canal.close()
  },[])
}
