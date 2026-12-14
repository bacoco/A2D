import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {Piece} from './Pieces'

export const exemple:Piece={nom:'Exemple du catalogue',planche:true}
export const source=(piece:Piece)=>piece.planche?'/planche.png':piece.url

export function Apercu({piece,choisir}:{piece:Piece,choisir?:()=>void}){
  const [zoom,changer]=useState(0)
  const [largeur,mesurer]=useState(0)
  const zone=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const f=zone.current!.ownerDocument.defaultView!
    const fermer=(e:KeyboardEvent)=>{if(e.key==='Escape')f.close()}
    f.addEventListener('keydown',fermer)
    return ()=>f.removeEventListener('keydown',fermer)
  },[])
  const actuel=()=>zoom||Math.round(100*(zone.current?.clientWidth||1)/(largeur||1))
  function ajuster(valeur:number){
    const el=zone.current!
    const x=(el.scrollLeft+el.clientWidth/2)/el.scrollWidth
    const y=(el.scrollTop+el.clientHeight/2)/el.scrollHeight
    changer(valeur)
    el.ownerDocument.defaultView!.requestAnimationFrame(()=>{
      el.scrollLeft=x*el.scrollWidth-el.clientWidth/2
      el.scrollTop=y*el.scrollHeight-el.clientHeight/2
    })
  }
  return <div className="visionneuse">
    <style>{`
      body{margin:0}
      .visionneuse{display:flex;flex-direction:column;height:100dvh;background:#e8eef8;color:#14213b;font:15px system-ui}
      .visionneuse header{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:white;padding:10px 16px;border-bottom:1px solid #d5ddec}
      .visionneuse strong{margin-right:auto;overflow-wrap:anywhere}
      .visionneuse button{min-height:44px;min-width:44px;border:0;border-radius:10px;padding:0 14px;cursor:pointer;background:#eef2fa;color:#213477;font:inherit}
      .visionneuse button:hover{background:#dce4ff}
      .visionneuse .joindre{background:#343ab6;color:white}
      .visionneuse .zone{overflow:auto;flex:1}
      .visionneuse img{display:block;margin:auto;max-width:none;height:auto}
    `}</style>
    <header>
      <strong>{piece.nom}</strong>
      <button aria-label="Réduire" disabled={!largeur||zoom===25} onClick={()=>ajuster(Math.max(25,actuel()-25))}>−</button>
      <button onClick={()=>ajuster(100)} title="Taille réelle">{zoom?zoom+' %':'100 %'}</button>
      <button aria-label="Agrandir" disabled={!largeur||zoom===400} onClick={()=>ajuster(Math.min(400,actuel()+25))}>+</button>
      <button onClick={()=>ajuster(0)}>Pleine largeur</button>
      {choisir&&<button className="joindre" onClick={choisir}>Joindre au message</button>}
      <button onClick={()=>zone.current!.ownerDocument.defaultView!.close()}>Fermer</button>
    </header>
    <div ref={zone} className="zone" tabIndex={0}>
      <img src={source(piece)} alt={piece.nom} onLoad={e=>mesurer(e.currentTarget.naturalWidth)}
        style={{width:zoom&&largeur?largeur*zoom/100:'100%'}}/>
    </div>
  </div>
}

export function ouvrirImage(piece:Piece,choisir?:()=>void){
  const f=window.open('','_blank','popup=yes,resizable=yes,width='+Math.max(1080,Math.min(1440,screen.availWidth-48))+',height='+Math.max(800,Math.min(1100,screen.availHeight-72)))
  if(!f)return false
  f.document.title=piece.nom+' · Shape'
  f.document.documentElement.lang='fr'
  const racine=createRoot(f.document.body.appendChild(f.document.createElement('main')))
  f.addEventListener('pagehide',()=>racine.unmount(),{once:true})
  racine.render(<Apercu piece={piece} choisir={choisir?()=>{choisir();f.close()}:undefined}/>)
  return true
}
