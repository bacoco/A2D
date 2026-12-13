import {flushSync} from 'react-dom'
import {useEffect,useRef} from 'react'
import {appeler} from '../rendu/direct'

type Etat={invitation:boolean,mode:string,statut:string,chat:boolean,discussionDisponible:boolean}
export function usePilotage(surfaceId:string,etat:Etat,agir:(action:string)=>void){
  const fenetre=useRef(crypto.randomUUID())
  const actuel=useRef({agir,etat})
  actuel.current={agir,etat}
  const signaler=async(id?:string,erreur?:string)=>{
    await appeler('signaler_telecommande',{surfaceId,fenetre:fenetre.current,etat:actuel.current.etat,id,erreur})
      .catch(()=>{})
  }
  useEffect(()=>{
    const flux=new EventSource('/telecommande?'+new URLSearchParams({surface:surfaceId,fenetre:fenetre.current}))
    flux.onmessage=e=>{
      const {id,action,remplacee}=JSON.parse(e.data)
      if(remplacee){flux.close();return}
      if(!action){void signaler();return}
      try{
        flushSync(()=>actuel.current.agir(action))
        void signaler(id)
      }catch(e){void signaler(id,String(e))}
    }
    return ()=>flux.close()
  },[surfaceId])
  useEffect(()=>{void signaler()},[etat.mode,etat.statut,etat.chat,etat.invitation])
}
