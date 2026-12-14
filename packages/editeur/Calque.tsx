import {useState,useLayoutEffect,useRef} from 'react'
import {localiser,type Cible} from './cibles'

type Point=[number,number]
export type Note={forme:string,points:Point[],cibles:Cible[],fil:string[],version:number}
export const formes=['Sélection','Cercle','Rectangle','Lasso','Flèche','Dessin','Objet']

function trace(forme:string,points:Point[]){
  const [x,y]=points[0],[u,v]=points.at(-1)!
  const dimensions={x:Math.min(x,u),y:Math.min(y,v),width:Math.abs(u-x),height:Math.abs(v-y)}
  if(forme==='Cercle')return <ellipse cx={(x+u)/2} cy={(y+v)/2} rx={dimensions.width/2} ry={dimensions.height/2}/>
  if(forme==='Rectangle')return <rect {...dimensions}/>
  if(forme==='Flèche')return <line x1={x} y1={y} x2={u} y2={v} markerEnd="url(#pointe)"/>
  return <polyline points={[...points,...(forme==='Lasso'?[points[0]]:[])].join(' ')}/>
}

function dedans(forme:string,points:Point[],a:number,b:number){
  const [x,y]=points[0],[u,v]=points.at(-1)!
  if(forme==='Cercle')return ((2*a-x-u)/(u-x))**2+((2*b-y-v)/(v-y))**2<=1
  if(forme==='Rectangle')return (a-x)*(a-u)<=0&&(b-y)*(b-v)<=0
  let ok=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [p,q]=points[i],[r,s]=points[j]
    if((q>b)!==(s>b)&&a<(r-p)*(b-q)/(s-q)+p)ok=!ok
  }
  return ok
}

export function Calque({forme,notes,version,ajouter}:{forme:string,notes:Note[],version:number,ajouter:(n:Note,commence:number)=>void}){
  // L'instant de l'appui qui commence la forme : dans une esquisse, la parole jusqu'à l'appui suivant la décrit.
  const appui=useRef(0)
  const [trait,tracer]=useState<Point[]>([])
  function point(e:React.PointerEvent<SVGSVGElement>):Point{
    const r=e.currentTarget.getBoundingClientRect()
    return [Math.round(1000*(e.clientX-r.left)/r.width),Math.round(1000*(e.clientY-r.top)/r.height)]
  }
  const fond=useRef<SVGSVGElement>(null)
  const [boites,placer]=useState<(DOMRect|undefined)[]>([])
  useLayoutEffect(()=>{
    const scene=fond.current!.parentElement!
    const observer=new ResizeObserver(()=>{
      const cadre=scene.getBoundingClientRect()
      placer(notes.map(n=>{
        const c=n.cibles[0]
        if(n.forme!=='Objet'||!c||n.version!==version)return
        const id=CSS.escape(c.id)
        const el=scene.querySelector('[data-surface]:not([hidden])')?.querySelector('[data-enfant="'+id+'"], [data-noeud="'+id+'"] > *')
        const r=el?.getBoundingClientRect()
        if(r?.width)return new DOMRect(r.left-cadre.left,r.top-cadre.top,r.width,r.height)
      }))
    })
    observer.observe(scene)
    return ()=>observer.disconnect()
  },[notes,version])
  return <>{boites.map((r,i)=>r&&notes[i]?.version===version&&<div key={i} className="ancre" data-note={i+1}
    style={{left:r.x,top:r.y,width:r.width,height:r.height}}><b>{i+1}</b></div>)}
  <svg ref={fond} className="calque"  viewBox="0 0 1000 1000" preserveAspectRatio="none"
    style={{pointerEvents:forme===formes[0]||forme==='Objet'?'none':'auto'}}
    onPointerDown={e=>{if(e.altKey)return;e.currentTarget.setPointerCapture(e.pointerId);appui.current=performance.timeOrigin+performance.now();tracer([point(e)])}}
    onPointerMove={e=>{if(trait.length&&trait.length<510)tracer([...trait,point(e)])}}
    onPointerCancel={()=>tracer([])}
    onPointerUp={e=>{
      if(!trait.length)return
      const points=[...trait,point(e)]
      tracer([])
      const svg=e.currentTarget
      const cadre=svg.getBoundingClientRect()
      const cibles=new Map<string,Cible>()
      if(['Cercle','Rectangle','Lasso'].includes(forme)){
        for(const el of svg.parentElement!.querySelectorAll('[data-noeud] > *,[data-enfant],td,th')){
          const r=el.getBoundingClientRect()
          if(!r.width||!dedans(forme,points,1000*(r.left+r.width/2-cadre.left)/cadre.width,1000*(r.top+r.height/2-cadre.top)/cadre.height))continue
          const c=localiser(el)
          if(c)cibles.set(JSON.stringify(c),c)
        }
      }else{
        const el=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.closest('[data-noeud]'))
        const c=el&&localiser(el)
        if(c)cibles.set(c.id,c)
      }
      ajouter({forme,points,cibles:[...cibles.values()],version,fil:[]},appui.current)
    }}>
    <defs><marker id="pointe" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#b34000"/></marker></defs>
    <g fill="none" stroke="#b34000" strokeWidth="3">
      {notes.map((n,i)=>n.version===version&&n.forme!=='Objet'&&n.points.length>0&&<g key={i} data-note={i+1}>
        {trace(n.forme,n.points)}
        <text x={n.points[0][0]} y={n.points[0][1]} stroke="white" paintOrder="stroke" fill="#8c3000">{i+1}</text>
      </g>)}
      {!!trait.length&&trace(forme,trait)}
    </g>
  </svg></>
}

// L'image envoyée au modèle : les formes de l'esquisse, numérotées, en noir sur fond blanc. Les points sont en millièmes de la page.
export async function esquissePng(notes:Note[],version:number){
  const l=1000,h=1300
  const p=([x,y]:Point)=>[Math.round(x*l/1000),Math.round(y*h/1000)] as const
  const formes=notes.map((n,i)=>{
    if(n.version!==version||n.forme==='Objet'||!n.points.length)return ''
    const [x,y]=p(n.points[0]),[u,v]=p(n.points.at(-1)!)
    const forme=n.forme==='Cercle'?`<ellipse cx="${(x+u)/2}" cy="${(y+v)/2}" rx="${Math.abs(u-x)/2}" ry="${Math.abs(v-y)/2}"/>`
      :n.forme==='Rectangle'?`<rect x="${Math.min(x,u)}" y="${Math.min(y,v)}" width="${Math.abs(u-x)}" height="${Math.abs(v-y)}"/>`
      :n.forme==='Flèche'?`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" marker-end="url(#p)"/>`
      :`<polyline points="${[...n.points,...(n.forme==='Lasso'?[n.points[0]]:[])].map(q=>p(q).join(',')).join(' ')}"/>`
    return forme+`<text x="${x+6}" y="${y+30}" fill="#c00" stroke="none" font-size="28" font-family="sans-serif">${i+1}</text>`
  }).join('')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}" fill="none" stroke="#161616" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><defs><marker id="p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#161616"/></marker></defs><rect width="${l}" height="${h}" fill="white" stroke="none"/>${formes}</svg>`
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await image.decode()
  const toile=document.createElement('canvas')
  toile.width=l;toile.height=h
  toile.getContext('2d')!.drawImage(image,0,0)
  return toile.toDataURL('image/png').split(',')[1]
}
