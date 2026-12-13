import {Icone} from './Icone'
import {useState} from 'react'

export const duo=new URLSearchParams(location.search).has('duo')
let distante:Window|null=null
let associee=''
export function ouvrir(vue:string,surface:string){
  if(duo&&vue!=='editeur'){
    if(distante&&!distante.closed&&associee===surface){
      distante.focus()
      if(vue==='chat')distante.postMessage('discussion',location.origin)
      return true
    }
    const gauche=Math.max(0,screen.availWidth-425)
    distante=window.open('',
      'a2dsfr_'+surface,'popup=yes,resizable=yes,width=400,height=740,left='+gauche+',top=50')
    if(distante){
      if(distante.location.href==='about:blank')
        distante.location.replace('/?voix&duo&surface='+encodeURIComponent(surface)+(vue==='chat'?'&discussion':''))
      else if(vue==='chat')distante.postMessage('discussion',location.origin)
      distante.focus()
    }
    associee=surface
    return !!distante
  }
  const taille=vue==='voix'?'360,height=440':vue==='chat'?'480,height=800':'1200,height=850'
  const f=window.open('/?'+vue+'&surface='+encodeURIComponent(surface),'_blank','popup=yes,resizable=yes,width='+taille)
  if(f)f.opener=null
  return !!f
}
export function Fenetres({surface}:{surface:string}){
  const [erreur,signaler]=useState(false)
  const autonome=document.documentElement.hasAttribute('data-autonome')
  return <nav className="fenetres" aria-label="Ouvrir une fenêtre">
    {Object.entries(duo?{voix:'Télécommande'}:{editeur:'Écran',...(!autonome?{chat:'Discussion'}:{}),voix:'Micro'}).map(([vue,nom])=>
      <button key={vue} onClick={()=>signaler(!ouvrir(vue,surface))}>{nom}<Icone nom="Fenêtre"/></button>)}
    {erreur&&<small>Autorisez les fenêtres pour cet atelier.</small>}
  </nav>
}
