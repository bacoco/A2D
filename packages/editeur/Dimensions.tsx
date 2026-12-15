import {useLayoutEffect,useState} from 'react'
import {createPortal} from 'react-dom'

type Bloc={id:string,component:string,enfants?:string[],largeur?:number,largeurPct?:number,hauteurMin?:number}
type Props={scene:HTMLDivElement,bloc:Bloc,parents:Bloc[],appliquer:(operation:object)=>void,ajouter?:()=>void}

export function cadre(scene:HTMLElement,id:string){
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

export function Dimensions({scene,bloc,parents,appliquer,ajouter}:Props){
  const [rect,placer]=useState<{left:number,top:number,width:number,height:number}>()
  const [depart,saisir]=useState<{x:number,y:number,base:number,w:number,h:number,unite:number,origine:number,sens:number}>()
  const [largeur,elargir]=useState(bloc.largeurPct??0)
  const [hauteur,grandir]=useState(bloc.hauteurMin??0)
  const col=[bloc,...parents].find(c=>typeof c.largeur==='number'&&c.enfants)
  const ligne=parents.find(p=>p.enfants?.includes(col?.id??''))
  const maximum=13-(ligne?.enfants?.length??1)
  const [extension,etendre]=useState(0)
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
  const dimensions=(largeurPct:number,hauteurMin:number)=>({operation:'retoucher',id:bloc.id,proprietes:{largeurPct,hauteurMin}})
  const taille=(l:number,h:number)=>appliquer(dimensions(l,h))
  const pleineLigne=()=>appliquer([
    {operation:'placer',id:bloc.id,repere:ligne?.id,cote:'apres'},
    dimensions(100,hauteur)
  ])
  const ajuster=(largeur:number)=>appliquer({operation:'repartir',id:col?.id,largeur})
  const gain=depart&&extension?(extension-col!.largeur!)*depart.unite:0
  const w=depart?Math.round(depart.base*largeur/100+gain):rect?.width
  // Les voisins se partagent les unités restantes, le reliquat va aux premiers.
  let gauche=rect?.left
  if(extension&&depart&&ligne?.enfants&&col){
    const avant=ligne.enfants.indexOf(col.id),autres=ligne.enfants.length-1
    const reste=12-extension
    const debut=avant*Math.floor(reste/autres)+Math.min(avant,reste%autres)
    gauche=depart.origine+debut*depart.unite
  }
  const poignees=col&&ligne?.enfants?.[0]!==col.id?[1,-1]:[1]
  const h=depart?hauteur:rect?.height
  const annuler=()=>{saisir(undefined);etendre(0);elargir(bloc.largeurPct??0);grandir(bloc.hauteurMin??0)}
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
      <label>Part de ligne <input type="number" aria-label="Part de la ligne" required min="1" max={maximum}
        value={part||''} onChange={e=>repartir(Number(e.target.value))}/> / 12</label>
      <button>Ajuster la ligne</button><button type="button" onClick={()=>ajuster(0)}>Équilibrer</button>
      {bloc!==col&&<button type="button" onClick={pleineLigne}>Sous la ligne, pleine largeur</button>}
    </form>}
    {rect&&createPortal(<div className="cadre-taille" style={{...rect,width:w,height:h,left:gauche}}>
      {depart&&<output>{extension?extension+' / 12':largeur+' %'} · {hauteur} px</output>}
      {ajouter&&!depart&&<button type="button" className="ajout-ici" aria-label="Ajouter un élément en dessous" title="Ajouter un élément en dessous" onClick={ajouter}>+</button>}
      {poignees.map(sens=><button key={sens} type="button" className={sens===1?'poignee':'poignee gauche'}
        aria-label={sens===1?'Redimensionner':'Redimensionner depuis la gauche'} title="Glisser pour redimensionner"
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
          const cellule=col&&el.closest<HTMLElement>(`[data-case="${CSS.escape(col.id)}"]`)
          const unite=cellule&&col?.largeur?cellule.getBoundingClientRect().width/col.largeur:0
          const origine=cellule?rect.left-cellule.getBoundingClientRect().left+cellule.parentElement!.getBoundingClientRect().left:0
          saisir({x:e.clientX,y:e.clientY,base,w:rect.width,h:rect.height,unite,origine,sens})
          elargir(Math.max(1,Math.min(100,Math.round(rect.width*100/base))))
          grandir(Math.round(rect.height))
        }}
        onPointerMove={e=>{
          if(!depart||!e.currentTarget.hasPointerCapture(e.pointerId))return
          const demande=depart.w+depart.sens*(e.clientX-depart.x)
          const surplus=demande-depart.base
          const cible=maximum<12&&depart.unite&&col?.largeur&&surplus>depart.unite/2
            ?Math.min(maximum,col.largeur+Math.round(surplus/depart.unite)):0
          etendre(cible)
          elargir(Math.max(1,Math.min(100,Math.round(demande*100/depart.base))))
          grandir(Math.max(1,Math.min(10000,Math.round(depart.h+e.clientY-depart.y))))
        }}
        onPointerCancel={annuler}
        onKeyDown={e=>{if(e.key==='Escape')annuler()}}
        onPointerUp={e=>{
          if(!depart)return
          if(Math.hypot(e.clientX-depart.x,e.clientY-depart.y)<3){annuler();return}
          saisir(undefined);etendre(0)
          const h=Math.abs(e.clientY-depart.y)<3?bloc.hauteurMin??0:hauteur
          if(extension)appliquer([{operation:'repartir',id:col!.id,largeur:extension},dimensions(100,h)])
          else taille(largeur,h)
        }}>{sens===1?'⤡':'⤢'}</button>)}
    </div>,scene)}
  </div>
}
