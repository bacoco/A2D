import {adresse} from '../../packages/adresse'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {oeuvres} from './page.mjs'
import './studio.css'

const papiers=[
  ['Porcelain','#fff9ec','#192648'],['Apricot','#ffad80','#342038'],
  ['Midnight','#142344','#fff3c9'],['Lichen','#d4e782','#253329']
]
const initial={image:'wave',titre:'After hours',ligne:'A study in motion',papier:0}
// Le brouillon appartient à la fenêtre du prototype, jamais à la télécommande.
const cle='a2d.print.v1'
function charger(){
  try{
    const p=JSON.parse(sessionStorage.getItem(cle)||'null')
    if(p&&Object.hasOwn(oeuvres,p.image)&&typeof p.titre==='string'&&typeof p.ligne==='string'&&
      Number.isInteger(p.papier)&&papiers[p.papier])return p as typeof initial
  }catch{}
  return initial
}

export function Studio({outil,entete,actions,id}:{outil:string,entete:ReactNode,actions:ReactNode,id:string}){
  const [p,set]=useState(charger)
  const [pret,disponible]=useState(false)
  const [erreur,signaler]=useState(false)
  const ref=useRef<HTMLCanvasElement>(null)
  const [nom,fond,encre]=papiers[p.papier]
  const [artiste,titre,date]=oeuvres[p.image as keyof typeof oeuvres]
  function changer(delta:Partial<typeof initial>){
    const prochain={...p,...delta}
    sessionStorage.setItem(cle,JSON.stringify(prochain))
    set(prochain)
  }
  useEffect(()=>{
    disponible(false);signaler(false)
    const image=new Image()
    image.onload=()=>{
      const ctx=ref.current?.getContext('2d')
      if(!ctx)return
      ctx.fillStyle=fond;ctx.fillRect(0,0,1200,1600)
      ctx.fillStyle=encre;ctx.font='bold 30px sans-serif'
      ctx.fillText(artiste.toUpperCase(),72,94)
      ctx.textAlign='right';ctx.fillText(date,1128,94);ctx.textAlign='left'
      ctx.fillRect(72,134,1056,3)
      ctx.font='158px Georgia, serif'
      ctx.fillText(p.titre,64,320,1060)
      const ratio=Math.max(1056/image.width,960/image.height)*(p.image==="wheat"?1.09:1)
      const w=1056/ratio,h=960/ratio
      ctx.drawImage(image,(image.width-w)/2,(image.height-h)/2,w,h,72,390,1056,960)
      ctx.font='italic 52px Georgia, serif';ctx.fillText(p.ligne,72,1440,1056)
      ctx.font='26px sans-serif';ctx.fillText(titre,72,1530)
      disponible(true)
    }
    image.onerror=()=>signaler(true)
    image.src=adresse('/assets/'+p.image+'.jpg')
    return ()=>{image.onload=image.onerror=null}
  },[p,artiste,titre,date,encre,fond])
  function exporter(){
    ref.current?.toBlob(blob=>{
      if(!blob){signaler(true);return}
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob);a.download='poster.png';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    },'image/png')
  }
  return <main className="print-studio" id={id}>
    <aside>
      {entete}
      <div className="print-options">
        {outil==='artwork'&&Object.entries(oeuvres).map(([image,[a,t]])=>
          <button key={image} aria-pressed={p.image===image} onClick={()=>changer({image})}>
            <img src={adresse('/assets/'+image+'.jpg')} alt=""/><span>{a}<small>{t}</small></span>
          </button>)}
        {outil==='type'&&<>
          <label>Headline<input maxLength={26} value={p.titre} onChange={e=>changer({titre:e.target.value})}/></label>
          <label>Subtitle<input maxLength={52} value={p.ligne} onChange={e=>changer({ligne:e.target.value})}/></label>
        </>}
        {outil==='color'&&papiers.map(([n,b,c],papier)=>
          <button key={n} aria-pressed={p.papier===papier} onClick={()=>changer({papier})}>
            <b style={{background:b,color:c}}>Aa</b>{n}
          </button>)}
        {outil==='export'&&<>
          <div>{artiste}<small>{nom} · 1200 × 1600 px</small></div>
          <button disabled={!pret} onClick={exporter}>↓ Download PNG</button>
        </>}
        {erreur&&<span role="alert">Poster unavailable. Check the artwork and try again.</span>}
      </div>
      <nav>{actions}</nav>
    </aside>
    <section aria-label="Poster preview">
      <canvas ref={ref} width="1200" height="1600" aria-label={p.titre+' · '+titre+' · '+p.ligne}/>
      <small>LIVE PREVIEW　 /　 3 : 4　 /　 {nom.toUpperCase()}</small>
    </section>
  </main>
}
