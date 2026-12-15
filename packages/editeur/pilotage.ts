import {adresse} from '../adresse'
import {flushSync} from 'react-dom'
import {useEffect,useRef} from 'react'
import {appeler} from '../rendu/direct'

type Etat={resultat:string,erreur:string,brouillonPlan?:unknown,entree:string,micros:{id:string,nom:string}[],directive?:string,question?:string,reponse?:string,piece?:string,onglet:string,active:string,outil:string,plan:boolean,disposition:string,invitation:boolean,mode:string,statut:string,chat:boolean,discussionDisponible:boolean}
export function usePilotage(surfaceId:string,etat:Etat,agir:(action:string,valeur?:string)=>void){
  const fenetre=useRef(crypto.randomUUID())
  const actuel=useRef({agir,etat})
  actuel.current={agir,etat}
  const signaler=async(id?:string,erreur?:string)=>{
    await appeler('signaler_telecommande',{surfaceId,fenetre:fenetre.current,etat:actuel.current.etat,id,erreur})
      .catch(()=>{})
  }
  useEffect(()=>{
    const flux=new EventSource(adresse('/telecommande?')+new URLSearchParams({surface:surfaceId,fenetre:fenetre.current}))
    flux.onmessage=e=>{
      const {id,action,valeur,remplacee}=JSON.parse(e.data)
      if(remplacee){flux.close();return}
      if(!action){void signaler();return}
      try{
        flushSync(()=>actuel.current.agir(action,valeur))
        void signaler(id)
      }catch(e){void signaler(id,String(e))}
    }
    return ()=>flux.close()
  },[surfaceId])
  useEffect(()=>{void signaler()},[etat.erreur,etat.resultat,etat.brouillonPlan,etat.reponse,etat.directive,etat.question,etat.piece,etat.entree,JSON.stringify(etat.micros),etat.mode,etat.statut,etat.chat,etat.invitation,etat.onglet,etat.active,etat.outil,etat.plan,etat.disposition])
}
