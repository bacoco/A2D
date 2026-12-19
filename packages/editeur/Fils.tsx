import {useLayoutEffect,useRef,useState} from 'react'
import {FlecheLien} from './FlecheLien'
import {meme,teinte,type Connexions,type Prise} from './LiensCanevas'

type Fil={point:Prise,x:number,y:number,finX:number,finY:number,d:string}
export function Fils({liens}:{liens:Connexions}){
  const couche=useRef<HTMLDivElement>(null)
  const [fils,tracer]=useState<Fil[]>([])
  useLayoutEffect(()=>{
    const el=couche.current!,zone=el.parentElement!
    let frame=0
    function lire(){
      const base=el.getBoundingClientRect()
      const pages=new Map([...zone.querySelectorAll<HTMLElement>('article[data-ecran]')].map(p=>[p.dataset.ecran,p]))
      // Réserver une zone de prise même si un autre fil traverse le rond.
      let masque='M0 0 H'+base.width+' V'+base.height+' H0 Z'
      for(const port of zone.querySelectorAll('.port-lien[data-principal=true] i')){
        const r=port.getBoundingClientRect()
        const x=r.left+r.width/2-base.left,y=r.top+r.height/2-base.top
        if(x>9&&x<base.width-9&&y>9&&y<base.height-9)
          masque+=' M'+(x-8)+' '+y+'a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z'
      }
      el.querySelector('svg')!.style.clipPath='path(evenodd,"'+masque+'")'
      const liste:Fil[]=[]
      const compte=new Map<string,number>()
      for(const lien of liens.traces){
        const source=pages.get(lien.source),cible=pages.get(lien.destination)
        if(!source||!cible||cible===source)continue
        const port=source.querySelector<HTMLElement>('.port-lien[data-element="'+CSS.escape(lien.element)+'"]')
        const rond=port?.querySelector('i')?.getBoundingClientRect()
        if(!rond?.width)continue
        const r=cible.getBoundingClientRect()
        const ox=rond.left+rond.width/2,oy=rond.top+rond.height/2
        if(oy<base.top||oy>base.bottom||r.bottom<base.top||r.top>base.bottom)continue
        const x=ox-base.left,y=oy-base.top
        const cote=ox<r.left?1:ox>r.right?-1:0
        const cle=lien.destination+'/'+cote+'/'+(cote?0:Math.sign(r.top-oy))
        const n=compte.get(cle)??0
        compte.set(cle,n+1)
        const decalage=Math.min(Math.ceil(n/2)*21,Math.max(0,(cote?r.height:r.width)/2-12))*(n%2?1:-1)
        const finX=(cote?cote>0?r.left:r.right:r.left+r.width/2+decalage)-base.left
        const finY=(cote?r.top+r.height/2+decalage:oy<r.top?r.top:r.bottom)-base.top
        const dx=cote*Math.max(42,Math.abs(finX-x)*.47),dy=cote?0:(finY-y)*.5
        const d=`M${x} ${y} C${x+dx} ${y+dy},${finX-dx} ${finY-dy},${finX} ${finY}`
        liste.push({point:{...lien,nom:port?.dataset.nom??lien.element},x:ox,y:oy,finX,finY,d})
      }
      tracer(liste)
    }
    function demander(){cancelAnimationFrame(frame);frame=requestAnimationFrame(lire)}
    const observer=new MutationObserver(liste=>{
      if(liste.some(m=>!el.contains(m.target)))demander()
    })
    observer.observe(zone,{subtree:true,childList:true,attributes:true,attributeFilter:['style','data-grand']})
    const mesure=new ResizeObserver(demander)
    mesure.observe(zone)
    zone.addEventListener('scroll',demander,true)
    lire()
    return ()=>{zone.removeEventListener('scroll',demander,true);observer.disconnect();mesure.disconnect();cancelAnimationFrame(frame)}
  },[liens.traces])
  const selection=liens.choix?.point
  return <div ref={couche} className="fils" data-selection={!!selection}>
    <svg className="liaisons" width="100%" height="100%" aria-hidden="true">
      {fils.map(({point,d})=><path key={point.source+'/'+point.element} d={d} data-source={point.source}
        data-element={point.element} data-actif={meme(point,selection)} stroke={teinte(point)}
        onPointerDown={e=>e.stopPropagation()} onClick={()=>liens.selectionner(liens.preparer(point))}/>)}
    </svg>
    {fils.map(({point,x,y,finX,finY})=><FlecheLien key={point.source+'/'+point.element} point={point}
      liens={liens} origine={{x,y}} style={{left:finX,top:finY}}/>)}
  </div>
}
