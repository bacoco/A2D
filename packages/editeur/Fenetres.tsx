import {useState} from 'react'

export function ouvrir(vue:string,surface:string){
  const taille=vue==='voix'?'360,height=440':vue==='chat'?'480,height=800':'1200,height=850'
  const f=window.open('/?'+vue+'&surface='+encodeURIComponent(surface),'_blank','popup=yes,resizable=yes,width='+taille)
  if(f)f.opener=null
  return !!f
}
export function Fenetres({surface}:{surface:string}){
  const [erreur,signaler]=useState(false)
  const autonome=document.documentElement.hasAttribute('data-autonome')
  return <nav className="fenetres" aria-label="Ouvrir une fenêtre">
    {Object.entries({editeur:'Écran',...(!autonome?{chat:'Discussion'}:{}),voix:'Micro'}).map(([vue,nom])=>
      <button key={vue} onClick={()=>signaler(!ouvrir(vue,surface))}>{nom} ↗</button>)}
    {erreur&&<small>Autorisez les fenêtres pour cet atelier.</small>}
  </nav>
}
