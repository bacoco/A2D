import {useEffect,useMemo,useState} from 'react'
import {appeler} from '../rendu/direct'
import type {Note} from './Calque'
import type {Cible} from './cibles'

type Contenu={selection:Cible[],dessins:Note[],remarques:Record<string,string>}
const vide:Contenu={selection:[],dessins:[],remarques:{}}
export function usePartage(surfaceId:string,version:number|undefined,principal:(id?:string)=>void,afficher:(s:string)=>void){
  const [etat,recevoir]=useState(vide)
  // Les écritures gardent la file et la révision de leur écran, même après un changement de vue.
  const canal=useMemo(()=>({file:Promise.resolve(),revision:-1,envois:0}),[surfaceId,version])
  useEffect(()=>{
    let actif=true
    if(!version){recevoir(vide);principal();return}
    async function lire(){
      if(canal.envois)return
      const c=await appeler('lire_contexte',{surfaceId})
      if(!actif||canal.envois||c.version!==version||c.revision<=canal.revision)return
      canal.revision=c.revision
      recevoir(c)
      principal(c.selection.at(-1)?.id)
    }
    const suivre=()=>{canal.file=canal.file.then(lire).catch(e=>afficher(String(e)))}
    suivre()
    const timer=setInterval(suivre,900)
    return ()=>{actif=false;clearInterval(timer)}
  },[surfaceId,version,principal,afficher,canal])
  function modifier(delta:Partial<Contenu>){
    if(!version||canal.revision<0){afficher('Synchronisation en cours, réessayez.');return}
    recevoir(e=>({...e,...delta}))
    if(delta.selection)principal(delta.selection.at(-1)?.id)
    canal.envois++
    canal.file=canal.file.then(async()=>{
      if(canal.revision<0)return
      const r=await appeler('enregistrer_contexte',{surfaceId,version,revision:canal.revision,...delta})
      canal.revision=r.revision
    }).catch(e=>{afficher(String(e));canal.revision=-1}).finally(()=>{canal.envois--})
  }
  return {etat,modifier,pret:canal.revision>=0}
}
