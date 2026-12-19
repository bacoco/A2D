import {useLayoutEffect,useRef,useState} from 'react'
import {FlecheLien} from './FlecheLien'
import type {Ecran} from './Canevas'
import type {Connexions,Prise} from './LiensCanevas'

// Les boutons d'un groupe ont leur propre identifiant, distinct de leur conteneur.
type Objet={element:string,nom:string,x:number,y:number,w:number,h:number}
function mesurer(doc:Document){
  const objets=new Map<string,Objet>()
  for(const noeud of doc.querySelectorAll<HTMLElement>('[data-noeud],[data-enfant]')){
    const element=noeud.dataset.enfant??noeud.dataset.noeud
    if(!element||element==='root'||noeud.querySelector('[data-enfant],[data-noeud]'))continue
    const el=noeud.dataset.enfant?noeud:noeud.querySelector<HTMLElement>('button,a,img')??noeud.firstElementChild??noeud
    if(el.closest(':disabled,[aria-disabled=true]'))continue
    const r=el.getBoundingClientRect()
    if(!r.width||!r.height||r.bottom<0||r.top>=752||r.left>=1120)continue
    const nom=(el.getAttribute('aria-label')||el.getAttribute('alt')||el.textContent||element).trim().slice(0,70)
    objets.set(element,{element,nom,x:r.left,y:r.top,w:Math.min(r.width,1120-r.left),h:Math.min(r.height,752-r.top)})
  }
  return [...objets.values()]
}

export function PointsLiens({page,liens}:{page:Ecran,liens:Connexions}){
  const ref=useRef<HTMLDivElement>(null)
  const [objets,placer]=useState<Objet[]>([])
  useLayoutEffect(()=>{
    const doc=ref.current?.parentElement?.querySelector('iframe')?.contentDocument
    if(!doc?.body)return
    let frame=0
    const lire=()=>{
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>placer(mesurer(doc)))
    }
    const changement=new MutationObserver(lire)
    const taille=new ResizeObserver(lire)
    changement.observe(doc.body,{childList:true,subtree:true,attributes:true,characterData:true})
    taille.observe(doc.body)
    doc.addEventListener('load',lire,true)
    doc.fonts.addEventListener('loadingdone',lire)
    lire()
    return ()=>{
      changement.disconnect();taille.disconnect();cancelAnimationFrame(frame)
      doc.removeEventListener('load',lire,true)
      doc.fonts.removeEventListener('loadingdone',lire)
    }
  },[page.id,page.version])
  const points=new Map<string,Prise>()
  for(const p of liens.graphe?.points??[])if(p.source===page.id)points.set(p.element,p)
  for(const l of liens.traces)if(l.source===page.id&&!points.has(l.element))
    points.set(l.element,{...l,nom:objets.find(o=>o.element===l.element)?.nom??l.element})
  const manquants=[...points.values()].filter(p=>!objets.some(o=>o.element===p.element))
  return <div ref={ref} className="points-liens">
    {objets.map(o=>{
      const p=points.get(o.element)
      return <FlecheLien key={o.element} point={p??{source:page.id,element:o.element,nom:o.nom}}
        principal={!!p} liens={liens} style={{left:o.x/11.2+'%',top:o.y/7.52+'%',width:o.w/11.2+'%',height:o.h/7.52+'%'}}/>
    })}
    {manquants.map((p,i)=><FlecheLien key={p.element} point={p} principal liens={liens}
      style={{bottom:4,left:100*(i+.5)/manquants.length+'%',width:1,height:14}}/>)}
  </div>
}
