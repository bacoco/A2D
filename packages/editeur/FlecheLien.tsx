import {useLayoutEffect,useRef,useState,type PointerEvent} from 'react'
import {createPortal} from 'react-dom'

type Geste={id:number,x:number,y:number,glisse:boolean,poignee:{x:number,y:number}}
type PositionFleche={x:number,y:number,cible?:HTMLElement}
type Props={nom:string,disabled:boolean,preparer:()=>void,ouvrir:(cible?:string)=>void}
function survol(e:PointerEvent<HTMLButtonElement>){
  const cible=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('article[data-ecran]')
  return cible&&!cible.contains(e.currentTarget)?cible:undefined
}

// La poignée garde les événements, même quand le pointeur passe au-dessus d'un aperçu.
export function FlecheLien({nom,disabled,preparer,ouvrir}:Props){
  const geste=useRef<Geste|undefined>(undefined)
  const ignorerClic=useRef(false)
  const [position,suivre]=useState<PositionFleche>()
  const cible=position?.cible
  useLayoutEffect(()=>{
    if(!cible)return
    cible.dataset.arrivee='true'
    return ()=>{delete cible.dataset.arrivee}
  },[cible])
  function annuler(){
    geste.current=undefined
    suivre(undefined)
  }
  function deplacer(e:PointerEvent<HTMLButtonElement>){
    const g=geste.current
    if(!g||g.id!==e.pointerId)return
    if(!g.glisse&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<5)return
    if(!g.glisse)preparer()
    g.glisse=true
    ignorerClic.current=true
    suivre({x:e.clientX,y:e.clientY,cible:survol(e)})
  }
  const g=geste.current
  const dx=g&&position?(position.x-g.poignee.x)*.5:0
  return <>
    <button className="tirer-lien" data-tirage={!!position} disabled={disabled}
      title="Glissez vers la page d’arrivée ou cliquez pour choisir le bouton" aria-label={'Relier depuis '+nom}
      onPointerDown={e=>{
        if(e.button!==0||!e.isPrimary)return
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.focus({preventScroll:true})
        ignorerClic.current=false
        const r=e.currentTarget.querySelector('svg')!.getBoundingClientRect()
        geste.current={id:e.pointerId,x:e.clientX,y:e.clientY,glisse:false,poignee:{x:r.x+r.width/2,y:r.y+r.height/2}}
      }}
      onPointerMove={deplacer}
      onPointerUp={e=>{
        if(geste.current?.id!==e.pointerId)return
        const destination=geste.current.glisse?survol(e)?.dataset.ecran:undefined
        annuler()
        if(destination)ouvrir(destination)
      }}
      onPointerCancel={annuler} onLostPointerCapture={annuler}
      onKeyDown={e=>{
        if(e.key==='Escape'&&geste.current){
          e.stopPropagation()
          ignorerClic.current=true
          annuler()
        }
      }}
      onClick={e=>{if(!e.detail||!ignorerClic.current)ouvrir()}}>
      <span>Relier</span>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="10" fill="currentColor"/>
        <path d="M5 10h10m-4-4 4 4-4 4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
    {position&&g&&createPortal(<svg className="fleche-glissee" aria-hidden="true">
      <defs><marker id="pointe-lien" refX="14" refY="7" markerWidth="16" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse">
        <polygon points="0,0 16,7 0,14" fill="currentColor"/>
      </marker></defs>
      <path d={`M${g.poignee.x} ${g.poignee.y} C${g.poignee.x+dx} ${g.poignee.y},${position.x-dx} ${position.y},${position.x} ${position.y}`}
        fill="none" stroke="currentColor" strokeWidth="3" markerEnd="url(#pointe-lien)"/>
    </svg>,document.body)}
  </>
}
