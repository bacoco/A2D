import {useEffect,useLayoutEffect,useRef,useState,type MouseEvent} from 'react'
import {createPortal} from 'react-dom'
import type {CreateSurfaceMessage} from '@a2ui/web_core/v1_0'
import type {Catalog} from '@a2ui/web_core'
import {destinationAncre,destinationLiee,lienExterne,type Interaction} from '../editeur/cibles'
import {creerMoteur} from '../rendu/moteur'
import {Surfaces} from '../rendu/Surfaces'
import type {Theme} from '../themes/suivre'
import {useCommentaires,type Ancre} from './CommentairesLecteur'

type Surface=CreateSurfaceMessage['createSurface']
export type ProjetExporte={format:1,projetId?:string,instantane?:string,revisionProjet?:number,pages:{nom:string,surface:Surface,ancrages?:Ancre[]}[],liens:Interaction[],theme:Theme}
type Vue={moteur:ReturnType<typeof creerMoteur>,conteneur:HTMLDivElement}

export function Lecteur({projet,catalogue}:{projet:ProjetExporte,catalogue:Catalog<any,any>}){
  const depart=projet.pages[0].surface.surfaceId
  const pages=projet.pages.map(({surface})=>({id:surface.surfaceId}))
  const depuisAdresse=()=>pages.find(p=>p.id===new URLSearchParams(location.search).get('page'))?.id??depart
  const [active,changer]=useState(depuisAdresse)
  const zone=useRef<HTMLDivElement>(null)
  const vues=useRef(new Map<string,Vue>())
  const publication=location.pathname
  const page=projet.pages.find(p=>p.surface.surfaceId===active)!
  const commentaires=useCommentaires(projet,page)
  let vue=vues.current.get(active)
  if(!vue){
    const moteur=creerMoteur([catalogue],()=>{})
    moteur.processMessages({version:'1.0',createSurface:page.surface})
    vue={moteur,conteneur:document.createElement('div')}
    vues.current.set(active,vue)
  }
  useEffect(()=>{
    if(history.state?.publication!==publication)history.replaceState({publication,profondeur:0},'')
    const retrouver=()=>changer(depuisAdresse())
    window.addEventListener('popstate',retrouver)
    return ()=>window.removeEventListener('popstate',retrouver)
  },[])
  useLayoutEffect(()=>{
    const navigue=zone.current!.hasChildNodes()
    // Garder les vues visitées montées conserve les formulaires natifs et liés.
    zone.current!.replaceChildren(vue.conteneur)
    document.title=page.nom
    if(!navigue)return
    window.scrollTo(0,0)
    const placerFocus=()=>{
      const titre=vue.conteneur.querySelector<HTMLElement>('main h1')??vue.conteneur.querySelector('main')
      if(!titre)return false
      titre.tabIndex=-1
      titre.focus({preventScroll:true})
      return true
    }
    if(placerFocus())return
    const attendreRendu=new MutationObserver(()=>{if(placerFocus())attendreRendu.disconnect()})
    attendreRendu.observe(vue.conteneur,{childList:true,subtree:true})
    return ()=>attendreRendu.disconnect()
  },[vue,page.nom])
  function ouvrir(id:string){
    if(id===active||!pages.some(p=>p.id===id))return
    const adresse=new URL(location.href)
    adresse.hash=''
    if(id===depart)adresse.searchParams.delete('page')
    else adresse.searchParams.set('page',id)
    history.pushState({publication,profondeur:(history.state?.profondeur??0)+1},'',adresse)
    changer(id)
  }
  function cliquer(e:MouseEvent){
    const el=e.target as Element
    if(commentaires.mode){e.preventDefault();e.stopPropagation();commentaires.selectionner(el);return}
    const liee=destinationLiee(el,active,projet.liens)
    const ancre=el.closest('a[href]')
    if(!liee&&!ancre)return
    e.preventDefault()
    if(liee)e.stopPropagation()
    if(el.closest(':disabled,[aria-disabled=true]'))return
    const destination=liee??destinationAncre(ancre?.getAttribute('href')??'',pages)
    if(!destination)return
    if(lienExterne(destination))window.open(destination,'_blank','noopener,noreferrer')
    else if(destination==='@retour'){
      if(history.state?.profondeur>0)history.back()
      else ouvrir(depart)
    }else ouvrir(destination)
  }
  return <>
    <div ref={zone} onClickCapture={cliquer} onSubmit={e=>e.preventDefault()} onKeyDownCapture={e=>{if(commentaires.mode&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();commentaires.selectionner(e.target as Element)}}}>
      {[...vues.current].map(([id,{moteur,conteneur}])=>createPortal(<Surfaces processor={moteur}/>,conteneur,id))}
    </div>
    {commentaires.panneau}
  </>
}
