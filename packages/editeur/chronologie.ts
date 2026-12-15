import {canalLocal} from '../adresse'
import {useEffect,useRef,useState} from 'react'
import {localiser} from './cibles'
import {appeler} from '../rendu/direct'

const canal=canalLocal('atelier-prise')
export function ecouter(surfaceId:string,depart:Promise<string>,debut:number){
  const prise=crypto.randomUUID()
  const bus=new BroadcastChannel(canal)
  const evenements:any[]=[]
  let termine=false
  let suspendue=false
  const annoncer=()=>bus.postMessage({surfaceId,prise,debut,suspendue})
  bus.onmessage=({data})=>{
    if(data.surfaceId!==surfaceId)return
    if(data.demande&&!termine)annoncer()
    else if(data.prise===prise&&data.geste)evenements.push(data.geste)
  }
  annoncer()
  return {pause:(valeur:boolean)=>{suspendue=valeur;annoncer()},terminer:async(fin:number,annuler:boolean)=>{
    termine=true
    bus.postMessage({surfaceId,fin})
    await new Promise(r=>setTimeout(r,100))
    bus.close()
    if(annuler)return
    const id=await depart
    const liste=evenements.filter(e=>e.instant>=debut&&e.instant<=fin).sort((a,b)=>a.instant-b.instant)
    for(let i=0;i<liste.length;i+=8)
      await appeler('ajouter_gestes',{surfaceId,prise:id,evenements:liste.slice(i,i+8)})
  }}
}
export function useChronologie(surfaceId:string,version:number|undefined,commandes=false){
  const [dictee,signaler]=useState(false)
  const zone=useRef<HTMLDivElement>(null)
  const envoyer=useRef<(type:string,detail:object)=>void>(()=>{})
  const courant=useRef(version)
  courant.current=version
  useEffect(()=>{
    if(commandes)return
    const scene=zone.current!
    const bus=new BroadcastChannel(canal)
    signaler(false)
    let prise:string|undefined
    const fenetre=crypto.randomUUID()
    bus.onmessage=({data})=>{
      if(data.surfaceId===surfaceId&&!data.demande){
        prise=data.suspendue?undefined:data.prise
        signaler(!!data.prise)
      }
    }
    bus.postMessage({surfaceId,demande:true})
    envoyer.current=(type,detail)=>{
      if(!prise||!courant.current)return
      const cadre=scene.getBoundingClientRect()
      bus.postMessage({surfaceId,prise,geste:{fenetre,type,version:courant.current,instant:performance.timeOrigin+performance.now(),
        largeur:cadre.width,hauteur:cadre.height,gauche:cadre.left,haut:cadre.top,zoom:devicePixelRatio*(visualViewport?.scale??1),...detail}})
    }
    const sortir=()=>envoyer.current('sortie',{})
    scene.addEventListener('pointerleave',sortir)
    let dernier=0
    let precedent:string|undefined
    const geste=(e:Event)=>{
      if(!prise)return
      const cadre=scene.getBoundingClientRect()
      if(e instanceof MouseEvent){
        if(!(e.target instanceof Element) || !scene.contains(e.target))return
        const cible=localiser(e.target as Element)
        if(e.type==='pointermove'){
          if(precedent===cible?.id&&e.timeStamp-dernier<80)return
          precedent=cible?.id
          dernier=e.timeStamp
        }
        envoyer.current(e.type,{x:e.clientX-cadre.left,y:e.clientY-cadre.top,cible})
      }else if(e.type==='scroll'){
        const el=e.target===document?document.scrollingElement:e.target
        if(!(el instanceof Element)||(!scene.contains(el)&&!el.contains(scene)))return
        envoyer.current('scroll',{x:el.scrollLeft,y:el.scrollTop,cible:localiser(el)})
      }else envoyer.current(e.type,{})
    }
    const types=['pointermove','pointerdown','click','dragstart','drop','pointerup']
    types.forEach(t=>window.addEventListener(t,geste,true))
    window.addEventListener('scroll',geste,true)
    window.addEventListener('resize',geste)
    visualViewport?.addEventListener('resize',geste)
    return ()=>{
      scene.removeEventListener('pointerleave',sortir)
      types.forEach(t=>window.removeEventListener(t,geste,true))
      window.removeEventListener('scroll',geste,true)
      window.removeEventListener('resize',geste)
      visualViewport?.removeEventListener('resize',geste)
      bus.close()
    }
  },[surfaceId,commandes])
  return {zone,envoyer,dictee}
}
