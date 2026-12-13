import type {Piece} from './Pieces'
import {useSyncExternalStore} from 'react'

type Message={role:'user'|'assistant',content:string,piece?:Piece,pieces?:Piece[],statut?:string}
type Fil={messages:Message[],debut:number}
const fils=new Map<string,Fil>()
const abonnements=new Set<()=>void>()
function suivre(f:()=>void){abonnements.add(f);return ()=>{abonnements.delete(f)}}
function lire(cle:string){
  if(!fils.has(cle)){
    let fil:Fil={messages:[],debut:0}
    try{
      const data=JSON.parse(sessionStorage.getItem(cle)??'null')
      if(Array.isArray(data?.messages)&&Number.isInteger(data.debut))fil=data
    }catch{}
    fils.set(cle,fil)
  }
  return fils.get(cle)!
}
export function useFil(surfaceId:string,espace=''){
  const cle='a2d:discussion:'+(espace?espace+':':'')+surfaceId
  const fil=useSyncExternalStore(suivre,()=>lire(cle))
  function sauver(v:Fil){
    fils.set(cle,v)
    try{sessionStorage.setItem(cle,JSON.stringify(v,(k,val)=>k==='url'?undefined:val))}catch{}
    abonnements.forEach(f=>f())
  }
  function ajouter(role:Message['role'],content:string,pieces?:Piece[]){
    const avant=lire(cle)
    if(content.trim())sauver({...avant,messages:[...avant.messages,{role,content:content.trim(),pieces}]})
    return avant.messages.length
  }
  function confirmer(index:number,statut:string){
    const avant=lire(cle)
    sauver({...avant,messages:avant.messages.map((m,i)=>i===index?{...m,statut}:m)})

  }
  function contexte(){
    const {messages,debut}=lire(cle)
    const actifs=messages.slice(debut)
    return (actifs.length>12?[actifs[0],...actifs.slice(-11)]:actifs).map(m=>({role:m.role,content:m.content.slice(0,6000)}))
  }
  function separer(){
    const avant=lire(cle)
    sauver({...avant,debut:avant.messages.length})
  }
  return {dialogue:fil.messages,ajouter,confirmer,contexte,separer}
}
