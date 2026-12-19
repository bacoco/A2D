import {useLayoutEffect,useRef,useState,type PointerEvent,type CSSProperties} from 'react'
import {createPortal} from 'react-dom'

type Geste={id:number,x:number,y:number,glisse:boolean,poignee:{x:number,y:number}}
type PositionFleche={x:number,y:number,cible?:HTMLElement}
import {meme,teinte,type Choix,type Connexions,type Prise} from './LiensCanevas'

type Props={point:Prise,liens:Connexions,style:CSSProperties,principal?:boolean,origine?:{x:number,y:number}}
function survol(e:PointerEvent<HTMLButtonElement>,source:string){
  const cible=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('article[data-ecran]')
  return cible&&cible.dataset.ecran!==source?cible:undefined
}

// Les deux extrémités gardent la même origine et la révision du début du geste.
export function FlecheLien({point,liens,style,principal,origine}:Props){
  const debut=useRef<Choix|undefined>(undefined)
  const destination=liens.lie(point)
  const nom=point.nom+(destination?' → '+liens.nom(destination):'')
  const couleur=teinte(point)
  const actif=meme(point,liens.choix?.point)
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
    g.glisse=true
    ignorerClic.current=true
    suivre({x:e.clientX,y:e.clientY,cible:survol(e,point.source)})
  }
  const g=geste.current
  const dx=g&&position?(position.x-g.poignee.x)*.5:0
  return <>
    <button className={origine?'arrivee-lien':'port-lien'} style={{...style,color:couleur}}
      data-tirage={!!position} data-principal={principal} data-actif={actif} data-lie={!!destination}
      data-nom={point.nom} data-element={point.element} data-source={point.source} disabled={liens.verrou}
      title={nom} aria-label={(origine?'Déplacer le lien de ':'Relier ')+liens.nom(point.source)+' · '+nom}
      onPointerDown={e=>{
        if(e.button!==0||!e.isPrimary)return
        debut.current=liens.preparer(point)
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.focus({preventScroll:true})
        ignorerClic.current=false
        const r=e.currentTarget.querySelector('i')!.getBoundingClientRect()
        geste.current={id:e.pointerId,x:e.clientX,y:e.clientY,glisse:false,poignee:origine??{x:r.x+r.width/2,y:r.y+r.height/2}}
      }}
      onPointerMove={deplacer}
      onPointerUp={e=>{
        if(geste.current?.id!==e.pointerId)return
        const destination=geste.current.glisse?survol(e,point.source)?.dataset.ecran:undefined
        annuler()
        if(destination&&debut.current)void liens.enregistrer(debut.current,destination)
      }}
      onPointerCancel={annuler} onLostPointerCapture={annuler}
      onKeyDown={e=>{
        if(e.key==='Escape'&&geste.current){
          e.stopPropagation()
          ignorerClic.current=true
          annuler()
        }
      }}
      onClick={e=>{
        if(!e.detail||!ignorerClic.current)liens.selectionner(liens.preparer(point),!origine||!e.detail)
      }}>
      <i aria-hidden="true"/>
    </button>
    {position&&g&&createPortal(<svg style={{color:couleur}} className="fleche-glissee" aria-hidden="true">
      <defs><marker id="pointe-lien" refX="14" refY="7" markerWidth="16" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse">
        <polygon points="0,0 16,7 0,14" fill="currentColor"/>
      </marker></defs>
      <path d={`M${g.poignee.x} ${g.poignee.y} C${g.poignee.x+dx} ${g.poignee.y},${position.x-dx} ${position.y},${position.x} ${position.y}`}
        fill="none" stroke="currentColor" strokeWidth="3" markerEnd="url(#pointe-lien)"/>
    </svg>,document.body)}
  </>
}
