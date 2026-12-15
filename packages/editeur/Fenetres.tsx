import {adresse,canalLocal} from '../adresse'
import {english} from './langue'
import {Icone} from './Icone'
import {useState} from 'react'

export const duo=new URLSearchParams(location.search).has('duo')
let distante:Window|null=null
let associee=''
function reprendre(fenetre:Window,vue:string){
  fenetre.focus()
  fenetre.postMessage(vue==='chat'?'discussion':'saisie',location.origin)
}
export function ouvrir(vue:string,surface:string){
  if(duo&&vue!=='editeur'){
    if(distante&&!distante.closed&&associee===surface){
      reprendre(distante,vue)
      return true
    }
    const ecran=screen as Screen & {availLeft?:number,availTop?:number}
    const x=ecran.availLeft??0,y=ecran.availTop??0
    const largeur=Math.min(400,Math.max(320,Math.round(screen.availWidth*0.28)))
    const gauche=x+screen.availWidth-largeur-16
    const hauteur=Math.min(740,screen.availHeight-64)
    if(matchMedia('(display-mode: standalone)').matches){
      window.moveTo(x+16,y+16)
      window.resizeTo(gauche-x-32,screen.availHeight-32)
    }
    distante=window.open('',
      canalLocal('a2dsfr_'+surface),`popup=yes,resizable=yes,width=${largeur},height=${hauteur},left=${gauche},top=${y+16}`)
    if(distante){
      if(distante.location.href==='about:blank')
        distante.location.replace(adresse('/?voix&duo&surface=')+encodeURIComponent(surface)+(english?'&lang=en':'')+(vue==='chat'?'&discussion':''))
      else reprendre(distante,vue)
    }
    associee=surface
    return !!distante
  }
  const taille=vue==='voix'?'360,height=440':vue==='chat'?'480,height=800':'1200,height=850'
  const f=window.open(adresse('/?')+vue+'&surface='+encodeURIComponent(surface),'_blank','popup=yes,resizable=yes,width='+taille)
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
