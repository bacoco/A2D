import {useState} from 'react'
import {localiser,type Cible} from './cibles'

type Point=[number,number]
export type Note={forme:string,points:Point[],cibles:Cible[],fil:string[],version:number}
export const formes=['Sélection','Cercle','Rectangle','Lasso','Flèche','Dessin']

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

export function Calque({forme,notes,version,ajouter}:{forme:string,notes:Note[],version:number,ajouter:(n:Note)=>void}){
  const [trait,tracer]=useState<Point[]>([])
  function point(e:React.PointerEvent<SVGSVGElement>):Point{
    const r=e.currentTarget.getBoundingClientRect()
    return [Math.round(1000*(e.clientX-r.left)/r.width),Math.round(1000*(e.clientY-r.top)/r.height)]
  }
  return <svg className="calque" viewBox="0 0 1000 1000" preserveAspectRatio="none"
    style={{pointerEvents:forme===formes[0]?'none':'auto'}}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);tracer([point(e)])}}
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
      ajouter({forme,points,cibles:[...cibles.values()],version,fil:[]})
    }}>
    <defs><marker id="pointe" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#b34000"/></marker></defs>
    <g fill="none" stroke="#b34000" strokeWidth="3">
      {notes.map((n,i)=>n.version===version&&<g key={i} data-note={i+1}>
        {trace(n.forme,n.points)}
        <text x={n.points[0][0]} y={n.points[0][1]} stroke="white" paintOrder="stroke" fill="#8c3000">{i+1}</text>
      </g>)}
      {!!trait.length&&trace(forme,trait)}
    </g>
  </svg>
}
