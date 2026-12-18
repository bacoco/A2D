import {diffuser} from './canal'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {Catalog} from '@a2ui/web_core'
import {appeler} from '../rendu/direct'
import {creerMoteur} from '../rendu/moteur'
import {Surfaces} from '../rendu/Surfaces'
import {Signature} from './Icone'
import {tr} from './langue'
import './canevas.css'

type Catalogue=Catalog<any,any>
type Intervention={intervention:string,auteur:string,id:string,champ:string,annulation?:boolean,version?:number,conflit?:boolean}
type Ecran={origine?:string,id:string,nom:string,version:number,enCours:Intervention[],activite:Intervention[]}
type Vue={demarrage:string,session:number,active?:string,pages:Ecran[]}

// Une seule connexion de thème pour toutes les vignettes. Chaque document conserve
// sa propre largeur de fenêtre, ses identifiants HTML et ses styles de catalogue.
function habiller(doc:Document){
  for(const style of document.head.querySelectorAll('link[rel="stylesheet"],style'))doc.head.append(style.cloneNode(true))
  const theme=document.getElementById('theme-canevas')!
  const copier=()=>{
    for(const nom of doc.documentElement.getAttributeNames())doc.documentElement.removeAttribute(nom)
    for(const a of document.documentElement.attributes)doc.documentElement.setAttribute(a.name,a.value)
    doc.body.querySelector('style[data-theme-prototype]')?.remove()
    const style=theme.querySelector('style')
    if(style)doc.body.append(style.cloneNode(true))
  }
  copier()
  const suivi=new MutationObserver(copier)
  suivi.observe(document.documentElement,{attributes:true})
  suivi.observe(theme,{childList:true,subtree:true,characterData:true})
  return ()=>suivi.disconnect()
}
function Miniature({catalogue,id}:{catalogue:Catalogue,id:string}){
  const cadre=useRef<HTMLIFrameElement>(null)
  const [moteur,charger]=useState<ReturnType<typeof creerMoteur>>()
  const [erreur,signaler]=useState(false)
  useEffect(()=>{
    let actif=true,timer:number
    const retirer=habiller(cadre.current!.contentDocument!)
    async function lire(){
      try{
        const createSurface=await appeler('lire_surface',{surfaceId:id})
        if(!actif)return
        const local=creerMoteur([catalogue],()=>{})
        local.processMessages({version:'1.0',createSurface})
        if(!local.getSurfaces().has(id))throw Error()
        charger(local);signaler(false)
      }catch{
        if(actif){signaler(true);timer=window.setTimeout(lire,3000)}
      }
    }
    void lire()
    return ()=>{actif=false;retirer();clearTimeout(timer)}
  },[catalogue,id])
  return <>
    <iframe ref={cadre} sandbox="allow-same-origin" title={id} tabIndex={-1} inert/>
    {moteur?createPortal(<Surfaces processor={moteur}/>,cadre.current!.contentDocument!.body):
      <span>{erreur?tr('Nouvel essai dans 3 s…','Retrying in 3 s…'):tr('Chargement…','Loading…')}</span>}
  </>
}
function Vignette({catalogue,page}:{catalogue:Catalogue,page:Ecran}){
  const cadre=useRef<HTMLDivElement>(null)
  const [visible,montrer]=useState(false)
  useEffect(()=>{
    const element=cadre.current!
    const taille=new ResizeObserver(([e])=>element.style.setProperty('--echelle',String(e.contentRect.width/1120)))
    const vue=new IntersectionObserver(([e])=>montrer(e.isIntersecting))
    taille.observe(element);vue.observe(element)
    return ()=>{taille.disconnect();vue.disconnect()}
  },[])
  return <div ref={cadre} className="cadre-canevas" aria-hidden="true">
    {visible&&<Miniature catalogue={catalogue} id={page.id} key={page.version}/>}
  </div>
}
function Attribution({action}:{action:Intervention}){
  return <><b>{action.auteur}</b> · {action.annulation?tr('annulation','undo'):action.champ==='libelle'?tr('libellé','label'):action.champ==='titre'?tr('titre','title'):tr('texte','text')} · {action.id} <small>#{action.intervention.slice(0,8)}</small></>
}
export function Canevas({catalogue,retour,selection}:{catalogue:Catalogue,retour?:()=>void,selection?:(page:string,mode:'Utiliser'|'Montrer')=>Promise<void>}){
  const [vue,recevoir]=useState<Vue>()
  const [horsLigne,signaler]=useState(false)
  const [attente,patienter]=useState('')
  const [erreur,dire]=useState('')
  const [grand,agrandir]=useState(false)
  useEffect(()=>{
    let actif=true,timer:number
    async function lire(){
      try{
        const r=await appeler('lire_canevas',{})
        if(actif){recevoir(r);signaler(false)}
      }catch{if(actif)signaler(true)}
      if(actif)timer=window.setTimeout(lire,1000)
    }
    void lire()
    return ()=>{actif=false;clearTimeout(timer)}
  },[])
  async function ouvrir(active:string,modifier=false){
    patienter(active);dire('')
    try{
      const mode=modifier?'Montrer':'Utiliser'
      if(selection)await selection(active,mode)
      else await appeler('piloter_page',{active,mode})
      diffuser({type:modifier?'editer-page':'voir-page'})
    }
    catch{dire(tr('Écran indisponible. Vérifiez le projet et réessayez.','Screen unavailable. Check the project and try again.'))}
    finally{patienter('')}
  }
  const pages=vue?.pages??[]
  const enCours=pages.reduce((n,p)=>n+p.enCours.length,0)
  return <main className="pupitre canevas">
    <div className="barre-canevas">
      {retour?<button onClick={retour}>← Accueil</button>:<Signature/>}
      <h1>{retour?'Mes pages':tr('Canevas','Canvas')}</h1>
      <span role="status">{horsLigne?tr('Hors ligne · reconnexion…','Offline · reconnecting…'):
        !vue?tr('Chargement…','Loading…'):retour?pages.length:tr('Écrans','Screens')+' · '+pages.length+'   /   '+tr('En cours','In progress')+' · '+enCours}</span>
      <button aria-pressed={grand} onClick={()=>agrandir(!grand)}>{tr('Grands aperçus','Large previews')}</button>
    </div>
    {erreur&&<p role="alert">{erreur}</p>}
    {vue&&!pages.length&&<p>{tr('Ajoutez un écran dans l’onglet Pages de la télécommande.','Add a screen in the remote’s Pages tab.')}</p>}
    <div className="grille-canevas" data-grand={grand}>
      {pages.map(p=>{
        const derniere=p.activite[0]
        const actif=vue?.active===p.id
        return <article key={vue?.demarrage+'/'+vue?.session+'/'+p.id+'/'+p.origine} aria-current={actif?'page':undefined}>
          <div className="apercu-canevas">
            <button disabled={horsLigne||!!attente} onClick={()=>void ouvrir(p.id)} aria-label={tr('Afficher dans la maquette','Show in preview')+' · '+p.nom}>
              <strong>{p.nom}</strong>
              <span>{attente===p.id?tr('Ouverture…','Opening…'):actif?tr('À l’écran','On screen'):tr('Afficher','Show')}</span>
            </button>
            <Vignette page={p} catalogue={catalogue}/>
          </div>
          <button className="editer-page" disabled={horsLigne||!!attente} onClick={()=>void ouvrir(p.id,true)}
            aria-label={tr('Modifier','Edit')+' · '+p.nom}>{tr('Modifier','Edit')} →</button>
          {p.enCours.map(a=><div className="en-cours" key={a.intervention}>
            {a.conflit?tr('Conflit','Conflict'):tr('En cours','In progress')} · <Attribution action={a}/>
          </div>)}
          {(!retour||derniere)&&<div className="auteur-canevas">v{p.version} · {derniere?.version===p.version?<Attribution action={derniere}/>:tr('Auteur non renseigné','Author unknown')}</div>}
          {!!p.activite.length&&<details>
            <summary>{tr('Dernières interventions','Recent edits')}</summary>
            {p.activite.map(a=><div key={a.version}>v{a.version} · <Attribution action={a}/></div>)}
          </details>}
        </article>
      })}
    </div>
  </main>
}
