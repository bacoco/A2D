import type {Piece} from './Pieces'
import {useSyncExternalStore} from 'react'

// affiche : ce que le fil montre à la place de content, par exemple une esquisse résumée au lieu de la consigne envoyée au modèle.
type Message={role:'user'|'assistant',content:string,piece?:Piece,pieces?:Piece[],statut?:string,affiche?:string[]}
type Fil={messages:Message[],debut:number,brouillon?:string,brouillonApercu?:boolean}
const fils=new Map<string,Fil>()
const abonnements=new Set<()=>void>()
const prefixe='a2d:discussion:'
const prefixeProjet='a2d:discussion-projet:'
const vide:Fil={messages:[],debut:0}
function publier(){abonnements.forEach(f=>f())}
function suivre(f:()=>void){abonnements.add(f);return ()=>{abonnements.delete(f)}}
function decoder(texte:string|null):Fil|undefined{
  try{
    const data=JSON.parse(texte??'null')
    if(Array.isArray(data?.messages)&&Number.isInteger(data.debut))return data
  }catch{}
}
function ancienFil(espace:string){
  const debut=prefixe+(espace?espace+':':'')
  const cles=Object.keys(sessionStorage).filter(cle=>cle.startsWith(debut)&&!cle.slice(debut.length).includes(':'))
  const anciens=cles.map(cle=>decoder(sessionStorage.getItem(cle))).filter(fil=>!!fil)
  if(anciens.length===1)return anciens[0]
  const messages=anciens.flatMap(fil=>fil.messages)
  // Les anciens messages par page restent consultables. Leur ordre entre pages est inconnu.
  return {messages,debut:messages.length}
}
function persister(cle:string,fil:Fil,projet:boolean){
  const stockage=projet?localStorage:sessionStorage
  stockage.setItem(cle,JSON.stringify(fil,(k,val)=>k==='url'?undefined:val))
}
function lire(cle:string,espace:string,projet:boolean){
  if(!fils.has(cle)){
    let fil:Fil=vide
    try{
      const data=decoder((projet?localStorage:sessionStorage).getItem(cle))
      if(data)fil=data
      else if(projet){
        fil=ancienFil(espace)
        if(fil.messages.length)persister(cle,fil,true)
      }
    }catch{}
    fils.set(cle,fil)
  }
  return fils.get(cle)!
}
window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||!e.key?.startsWith(prefixeProjet))return
  fils.set(e.key,decoder(e.newValue)??vide)
  publier()
})
export function useFil(surfaceId:string,espace='',projet=false){
  const cle=projet?prefixeProjet+(espace||'initial'):prefixe+(espace?espace+':':'')+surfaceId
  const lireFil=()=>lire(cle,espace,projet)
  const fil=useSyncExternalStore(suivre,lireFil)
  function sauver(v:Fil){
    fils.set(cle,v)
    try{persister(cle,v,projet)}catch{}
    publier()
  }
  function ajouter(role:Message['role'],content:string,pieces?:Piece[],affiche?:string[]){
    const avant=lireFil()
    if(content.trim())sauver({...avant,messages:[...avant.messages,{role,content:content.trim(),pieces,affiche}]})
    return avant.messages.length
  }
  function confirmer(index:number,statut:string){
    const avant=lireFil()
    sauver({...avant,messages:avant.messages.map((m,i)=>i===index?{...m,statut}:m)})
  }
  function contexte(){
    const {messages,debut}=lireFil()
    const actifs=messages.slice(debut)
    return (actifs.length>12?[actifs[0],...actifs.slice(-11)]:actifs).map(m=>({role:m.role,content:m.content.slice(0,6000)}))
  }
  function separer(){
    const avant=lireFil()
    sauver({...avant,debut:avant.messages.length})
  }
  // Nouvelle conversation : fil affiché, contexte du modèle et saisie repartent de zéro.
  function vider(){sauver(vide)}
  function saisirBrouillon(suite:string|((ancien:string)=>string),apercu?:boolean){
    const avant=lireFil()
    const brouillon=typeof suite==='string'?suite:suite(avant.brouillon??'')
    // Corriger un brouillon refusé ne change pas son mode d’envoi. Le vider ouvre une nouvelle demande.
    const brouillonApercu=!!brouillon.trim()&&(apercu??!!avant.brouillonApercu)
    if(brouillon!==(avant.brouillon??'')||brouillonApercu!==!!avant.brouillonApercu)
      sauver({...avant,brouillon,brouillonApercu})
  }
  return {dialogue:fil.messages,brouillon:fil.brouillon??'',brouillonApercu:fil.brouillonApercu,saisirBrouillon,ajouter,confirmer,contexte,separer,vider}
}
