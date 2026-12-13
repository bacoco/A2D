import {useLayoutEffect,useState} from 'react'
import {createPortal} from 'react-dom'

type Bloc={id:string,component:string,enfants?:string[],largeur?:number,largeurPct?:number,hauteurMin?:number}
type Props={scene:HTMLDivElement,bloc:Bloc,parents:Bloc[],appliquer:(operation:object)=>void}

function cadre(scene:HTMLElement,id:string){
  const surface=scene.querySelector('[data-surface]:not([hidden])')
  const cle=CSS.escape(id)
  const el=surface?.querySelector<HTMLElement>(`[data-enfant="${cle}"],[data-noeud="${cle}"]`)
  if(!el)return
  if(el.offsetWidth)return el
  const caseGrille=el.closest<HTMLElement>(`[data-case="${cle}"]`)
  if(caseGrille)return caseGrille
  if(id==='root'&&surface instanceof HTMLElement&&surface.offsetWidth)return surface
  return Array.from(el.querySelectorAll<HTMLElement>(':scope > :not([hidden])')).find(n=>n.offsetWidth)
}

export function Dimensions({scene,bloc,parents,appliquer}:Props){
  const [rect,placer]=useState<{left:number,top:number,width:number,height:number}>()
  const [depart,saisir]=useState<{x:number,y:number,base:number,w:number,h:number}>()
  const [largeur,elargir]=useState(bloc.largeurPct??0)
  const [hauteur,grandir]=useState(bloc.hauteurMin??0)
  const col=[bloc,...parents].find(c=>typeof c.largeur==='number'&&c.enfants)
  const ligne=parents.find(p=>p.enfants?.includes(col?.id??''))
  const [part,repartir]=useState(col?.largeur??0)
  useLayoutEffect(()=>{
    const el=cadre(scene,bloc.id)
    if(!el)return
    function mesurer(){
      const r=el!.getBoundingClientRect(),s=scene.getBoundingClientRect()
      placer(r.width?{left:r.left-s.left,top:r.top-s.top,width:r.width,height:r.height}:undefined)
    }
    const suivi=new ResizeObserver(mesurer)
    suivi.observe(el);suivi.observe(scene)
    mesurer()
    return ()=>suivi.disconnect()
  },[scene,bloc.id])
  const taille=(largeurPct:number,hauteurMin:number)=>appliquer({operation:'retoucher',id:bloc.id,proprietes:{largeurPct,hauteurMin}})
  const ajuster=(largeur:number)=>appliquer({operation:'repartir',id:col?.id,largeur})
  const w=depart?Math.round(depart.base*largeur/100):rect?.width
  const h=depart?hauteur:rect?.height
  const annuler=()=>{saisir(undefined);elargir(bloc.largeurPct??0);grandir(bloc.hauteurMin??0)}
  return <div className="outils dimensions">
    <strong>{bloc.component}</strong>
    <form onSubmit={e=>{e.preventDefault();taille(largeur,hauteur)}}>
      <label>Largeur (%) <input aria-label="Largeur en pourcentage" type="number" min="0" max="100" placeholder="Auto"
        value={largeur||''} onChange={e=>elargir(Number(e.target.value))}/></label>
      <label>Hauteur min. (px) <input aria-label="Hauteur minimale" type="number" min="0" max="10000" placeholder="Auto"
        value={hauteur||''} onChange={e=>grandir(Number(e.target.value))}/></label>
      <button>Appliquer</button>
      <button type="button" onClick={()=>{elargir(0);grandir(0);taille(0,0)}}>Taille auto</button>
    </form>
    {col&&ligne&&ligne.enfants!.length>1&&<form onSubmit={e=>{e.preventDefault();ajuster(part)}}>
      <label>Part de ligne <input type="number" aria-label="Part de la ligne" required min="1" max={13-ligne.enfants!.length}
        value={part||''} onChange={e=>repartir(Number(e.target.value))}/> / 12</label>
      <button>Ajuster la ligne</button><button type="button" onClick={()=>ajuster(0)}>Équilibrer</button>
    </form>}
    {rect&&createPortal(<div className="cadre-taille" style={{...rect,width:w,height:h}}>
      {depart&&<output>{largeur} % · {hauteur} px</output>}
      <button type="button" className="poignee" aria-label="Redimensionner" title="Glisser pour redimensionner"
        onClick={e=>{if(e.detail===0)scene.closest('.apercu')?.querySelector<HTMLInputElement>('.dimensions input')?.focus()}}
        onPointerDown={e=>{
          if(e.button!==0||!e.isPrimary)return
          const el=cadre(scene,bloc.id)
          if(!el)return
          let p=el.dataset.case===bloc.id?el:el.parentElement
          while(p&&!p.clientWidth)p=p.parentElement
          if(!p)return
          const style=getComputedStyle(p)
          const base=p.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
          if(base<=0)return
          e.currentTarget.setPointerCapture(e.pointerId)
          saisir({x:e.clientX,y:e.clientY,base,w:rect.width,h:rect.height})
          elargir(Math.max(1,Math.min(100,Math.round(rect.width*100/base))))
          grandir(Math.round(rect.height))
        }}
        onPointerMove={e=>{
          if(!depart||!e.currentTarget.hasPointerCapture(e.pointerId))return
          elargir(Math.max(1,Math.min(100,Math.round((depart.w+e.clientX-depart.x)*100/depart.base))))
          grandir(Math.max(1,Math.min(10000,Math.round(depart.h+e.clientY-depart.y))))
        }}
        onPointerCancel={annuler}
        onKeyDown={e=>{if(e.key==='Escape')annuler()}}
        onPointerUp={e=>{
          if(!depart)return
          if(Math.hypot(e.clientX-depart.x,e.clientY-depart.y)<3){annuler();return}
          saisir(undefined);taille(largeur,hauteur)
        }}>⤡</button>
    </div>,scene)}
  </div>
}
