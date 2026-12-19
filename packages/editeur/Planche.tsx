import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react'
import {appeler} from '../rendu/direct'
import type {useLiensCanevas} from './LiensCanevas'
import type {Ecran,Vue} from './Canevas'
import './planche.css'

type Point={x:number,y:number}
export type Cadre=Point&{zoom:number}
type Props={
  vue:Vue,depart?:Cadre,memoriser:(c:Cadre)=>void,
  connexions:ReturnType<typeof useLiensCanevas>,entete:ReactNode,dessiner:(e:Ecran)=>ReactNode,
  publier:(id:string,p:Point,revision:number)=>void,horsLigne:boolean
}
const largeur=460,hauteur=309
const borner=(z:number)=>Math.max(.05,Math.min(3,z))
export function Planche({vue,depart,memoriser,entete,connexions,dessiner,publier,horsLigne}:Props){
  const zone=useRef<HTMLDivElement>(null)
  const [cadre,cadrer]=useState<Cadre|undefined>(depart)
  const [taille,mesurer]=useState({x:0,y:0})
  const [courante,choisir]=useState('')
  const {visibles:liens,afficher:relier}=connexions
  const [message,dire]=useState('')
  const [sauvegarde,sauver]=useState(false)
  const [mobile,placer]=useState<{id:string,position:Point}>()
  const geste=useRef<{id?:string,pointeur:number,debut:Point,origine:Point,zoom:number,revision:number,bouge:boolean}|undefined>(undefined)
  const {pages,active,revision}=vue
  const colonnes=Math.ceil(Math.sqrt(pages.length))
  const positions=pages.map((p,i)=>mobile?.id===p.id?mobile.position:p.position??{x:i%colonnes*560,y:Math.floor(i/colonnes)*490})
  const gauche=Math.min(...positions.map(p=>p.x)),haut=Math.min(...positions.map(p=>p.y))
  const w=Math.max(...positions.map(p=>p.x))+largeur-gauche,h=Math.max(...positions.map(p=>p.y))+hauteur-haut
  const z=borner(Math.min(1.35,(taille.x-92)/w,(taille.y-153)/h))
  const tout={zoom:z,x:(taille.x-w*z)/2-gauche*z,y:(taille.y-h*z)/2-haut*z-8}
  const camera=cadre??tout
  const {x,y,zoom}=camera
  useLayoutEffect(()=>{
    const el=zone.current!
    const lire=()=>mesurer({x:el.clientWidth,y:el.clientHeight})
    const mesure=new ResizeObserver(lire)
    mesure.observe(el);lire()
    return ()=>mesure.disconnect()
  },[])
  useEffect(()=>{if(taille.x)memoriser(camera)},[x,y,zoom,taille.x])
  function changer(facteur:number,cx=taille.x/2,cy=taille.y/2){
    const cible=borner(zoom*facteur)
    cadrer({zoom:cible,x:cx-(cx-x)*cible/zoom,y:cy-(cy-y)*cible/zoom})
  }
  useEffect(()=>{
    const el=zone.current!
    const roue=(e:WheelEvent)=>{
      e.preventDefault()
      const r=el.getBoundingClientRect()
      if(e.shiftKey)cadrer({x:x-e.deltaY,y,zoom})
      else changer(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.0025),e.clientX-r.left,e.clientY-r.top)
    }
    el.addEventListener('wheel',roue,{passive:false})
    return ()=>el.removeEventListener('wheel',roue)
  },[x,y,zoom])
  function prendre(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0&&e.button!==1)return
    const cible=e.target as HTMLElement
    if(cible.closest('button,a,summary,input'))return
    const id=cible.closest<HTMLElement>('[data-poignee]')?.dataset.poignee
    if(id&&(sauvegarde||horsLigne))return
    e.preventDefault()
    zone.current!.setPointerCapture(e.pointerId)
    choisir(id??'')
    geste.current={id,pointeur:e.pointerId,debut:{x:e.clientX,y:e.clientY},origine:id?positions[pages.findIndex(p=>p.id===id)]:camera,zoom,revision,bouge:false}
    cadrer(camera)
  }
  function deplacer(e:PointerEvent<HTMLDivElement>){
    const g=geste.current
    if(!g||e.pointerId!==g.pointeur)return
    const dx=e.clientX-g.debut.x,dy=e.clientY-g.debut.y
    if(!g.bouge&&Math.hypot(dx,dy)<3)return
    g.bouge=true
    if(g.id)placer({id:g.id,position:{x:Math.round(g.origine.x+dx/g.zoom),y:Math.round(g.origine.y+dy/g.zoom)}})
    else cadrer({x:g.origine.x+dx,y:g.origine.y+dy,zoom:g.zoom})
  }
  async function terminer(e:PointerEvent<HTMLDivElement>){
    const g=geste.current
    if(!g||e.pointerId!==g.pointeur)return
    geste.current=undefined
    if(!g.id||!g.bouge||!mobile){placer(undefined);return}
    sauver(true);dire('')
    try{
      const r=await appeler('placer_page',{surfaceId:g.id,canevas:true,revision:g.revision,...mobile.position})
      publier(g.id,mobile.position,r.revisionCanevas)
    }catch{dire('Déplacement non enregistré. Vérifiez la connexion et la version du projet.')}
    finally{sauver(false);placer(undefined)}
  }
  function centrer(i:number){
    const cible=borner(Math.min((taille.x-110)/largeur,(taille.y-138)/hauteur))
    cadrer({zoom:cible,x:taille.x/2-(positions[i].x+largeur/2)*cible,y:taille.y/2-(positions[i].y+hauteur/2)*cible})
    choisir(pages[i].id)
  }
  return <main className="pupitre canevas libre">
    <div className="barre-canevas">
      {entete}
      <button disabled={connexions.enCours} aria-pressed={liens} onClick={()=>relier(!liens)}>Liens</button>
      <div className="echelle">
        <button aria-label="Réduire le zoom" onClick={()=>changer(.8)}>−</button>
        <output>{Math.round(zoom*100)} %</output>
        <button aria-label="Agrandir le zoom" onClick={()=>changer(1.25)}>+</button>
      </div>
      <button onClick={()=>cadrer(undefined)}>Tout voir</button>
    </div>
    {connexions.panneau}
    <div className="plan-libre" ref={zone} tabIndex={0} aria-label="Canevas des maquettes"
      onPointerDown={prendre} onPointerMove={deplacer} onPointerUp={terminer}
      onPointerCancel={()=>{geste.current=undefined;placer(undefined)}}
      onKeyDown={e=>{if(e.target===zone.current){
        if(e.key==='0')cadrer(undefined)
        if(e.key==='+')changer(1.25)
        if(e.key==='-')changer(.8)
      }}}
      style={{backgroundPosition:x+'px '+y+'px',backgroundSize:Math.max(14,32*zoom)+'px '+Math.max(14,32*zoom)+'px'}}>
      {connexions.traces.length>0&&<svg className="liaisons" data-isole={!liens} width="100%" height="100%" aria-hidden="true">
        <defs><marker id="direction" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#5255bb"/></marker></defs>
        {connexions.traces.map((l,i)=>{
          const a=positions[pages.findIndex(p=>p.id===l.source)],b=positions[pages.findIndex(p=>p.id===l.destination)]
          if(!a||!b||a===b)return null
          const droite=b.x>=a.x
          const ax=x+(a.x+(droite?largeur:0))*zoom,ay=y+(a.y+hauteur/2)*zoom
          const bx=x+(b.x+(droite?0:largeur))*zoom,by=y+(b.y+hauteur/2)*zoom
          const dx=droite?48:-48
          return <path key={i} d={`M${ax} ${ay} C${ax+dx} ${ay},${bx-dx} ${by},${bx} ${by}`} fill="none" stroke="#5255bb" strokeWidth={liens?2:3} markerEnd="url(#direction)"/>
        })}
      </svg>}
      {taille.x>0&&pages.map((page,i)=>{
        const p=positions[i]
        const large=largeur*zoom,haut=hauteur*zoom
        return <article data-ecran={page.id} key={page.id} {...connexions.depot(page)} aria-current={page.id===active?'page':undefined}
          style={{transform:`translate(${x+p.x*zoom}px,${y+p.y*zoom}px)`,width:large,height:haut,zIndex:page.id===courante?3:1}}>
          <div className="poignee-plan" data-poignee={page.id} title="Glisser pour déplacer cette page" onDoubleClick={()=>centrer(i)}>
            <span aria-hidden="true">⠿</span><strong>{page.nom}</strong>
            <button aria-label={'Centrer '+page.nom} onClick={()=>centrer(i)}>⛶</button>
          </div>
          {dessiner(page)}
          {connexions.boutons(page)}
        </article>
      })}
    </div>
    <footer role="status">{horsLigne?'Reconnexion…':message|| (sauvegarde?'Enregistrement…':liens?'Glissez un bouton sur sa destination ou cliquez sur les deux successivement.':'Glissez la flèche de Relier vers une page · Glissez un titre pour déplacer la page · Molette pour zoomer')}</footer>
  </main>
}
