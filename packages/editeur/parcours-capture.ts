// La capture reste dans le navigateur. Vérifier l'onglet réellement partagé et
// la présence d'un repère dans la trame produite APRÈS le masquage à la source.
type Piste=MediaStreamTrack&{getCaptureHandle?:()=>{handle:string,origin?:string}|null}
type Appareils=MediaDevices&{setCaptureHandleConfig?:(a:{handle:string,exposeOrigin:boolean,permittedOrigins:string[]})=>void}
type OptionsCapture=DisplayMediaStreamOptions&{preferCurrentTab:boolean,surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'}
export type CaptureParcours={prendre:(cible:Element)=>Promise<string|undefined>,fermer:()=>void}
const prive='.scene input:not([type=button]):not([type=submit]),.scene textarea,.scene select,.scene [contenteditable],.scene iframe,.scene object,.scene embed,.guidage-commandes'

export async function ouvrirCapture(fin:()=>void):Promise<CaptureParcours>{
  const appareils=navigator.mediaDevices as Appareils|undefined
  if(!appareils?.getDisplayMedia||!appareils.setCaptureHandleConfig)throw Error('Capture d’onglet indisponible sur ce navigateur ou cette adresse.')
  const handle=crypto.randomUUID()
  appareils.setCaptureHandleConfig({handle,exposeOrigin:true,permittedOrigins:[location.origin]})
  let flux:MediaStream|undefined
  const fermer=()=>{
    flux?.getTracks().forEach(p=>p.stop())
    appareils.setCaptureHandleConfig?.({handle:'',exposeOrigin:false,permittedOrigins:[]})
  }
  try{
    const options:OptionsCapture={video:{displaySurface:'browser',frameRate:15},audio:false,preferCurrentTab:true,surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'}
    flux=await appareils.getDisplayMedia(options)
    const piste=flux.getVideoTracks()[0] as Piste|undefined
    const correcte=()=>piste?.readyState==='live'&&piste.getCaptureHandle?.()?.handle===handle
    if(!correcte())throw Error('Sélectionnez l’onglet Maquette de Shape pour illustrer le guide.')
    const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=flux
    await video.play()
    piste!.addEventListener('ended',fin,{once:true})
    piste!.addEventListener('capturehandlechange',()=>{if(!correcte())fin()})
    let file=Promise.resolve<unknown>(undefined),sequence=0
    async function prendre(cible:Element){
      if(!correcte()||!cible.isConnected||!video.videoWidth||!video.videoHeight)return
      // Opacité à la source : ces éléments ne peuvent pas figurer dans la trame
      // validée, même après un défilement ou un changement de taille de la fenêtre.
      const elements=[...document.querySelectorAll<HTMLElement>(prive),...Array.from(document.querySelectorAll<HTMLElement>('.scene *')).filter(e=>e.shadowRoot)]
      for(const el of elements)el.dataset.parcoursPrive=''
      document.documentElement.classList.add('parcours-masque')
      const marque=document.createElement('div'),couleur=++sequence%2?[29,133,197]:[207,45,91]
      marque.style.cssText=`position:fixed;left:0;top:0;width:20px;height:20px;z-index:2147483647;pointer-events:none;background:rgb(${couleur.join(',')})`
      document.body.append(marque)
      try{
        const facteur=Math.min(1,1440/video.videoWidth)
        const toile=document.createElement('canvas');toile.width=Math.round(video.videoWidth*facteur);toile.height=Math.round(video.videoHeight*facteur)
        const contexte=toile.getContext('2d',{willReadFrequently:true});if(!contexte)return
        const x=toile.width/window.innerWidth,y=toile.height/window.innerHeight
        // Attendre la trame qui contient le repère. Si la capture reste ancienne,
        // partager l'étape sans image plutôt qu'une image dont les champs sont visibles.
        const nouvelle=await new Promise<boolean>(resoudre=>{
          let rappel:number|undefined
          const minuterie=window.setTimeout(()=>{if(rappel!==undefined)video.cancelVideoFrameCallback(rappel);resoudre(false)},650)
          const lire=()=>{
            if(!correcte()||!cible.isConnected){clearTimeout(minuterie);resoudre(false);return}
            contexte.drawImage(video,0,0,toile.width,toile.height)
            const pixel=contexte.getImageData(Math.round(9*x),Math.round(9*y),1,1).data
            if(couleur.every((v,i)=>Math.abs(v-pixel[i])<25)){clearTimeout(minuterie);resoudre(true)}
            else rappel=video.requestVideoFrameCallback(lire)
          }
          rappel=video.requestVideoFrameCallback(lire)
        })
        if(!nouvelle)return
        const rectangle=(el:Element)=>{const r=el.getBoundingClientRect();return [Math.floor(r.x*x),Math.floor(r.y*y),Math.ceil(r.width*x),Math.ceil(r.height*y)] as const}
        contexte.fillStyle='#dedede'
        contexte.fillRect(0,0,Math.ceil(21*x),Math.ceil(21*y))
        for(const el of [...elements,...document.querySelectorAll(prive+',.parcours-commandes')]){
          const [a,b,w,h]=rectangle(el);contexte.fillRect(a-3,b-3,w+6,h+6)
        }
        const [a,b,w,h]=rectangle(cible)
        contexte.strokeStyle='#2855de';contexte.lineWidth=3;contexte.strokeRect(a-2,b-2,w+4,h+4)
        return toile.toDataURL('image/jpeg',.84)
      }finally{
        marque.remove();document.documentElement.classList.remove('parcours-masque')
        for(const el of elements)delete el.dataset.parcoursPrive
      }
    }
    return {fermer:()=>{video.pause();video.srcObject=null;fermer()},prendre(cible){
      const suivante=file.then(()=>prendre(cible));file=suivante.catch(()=>undefined);return suivante
    }}
  }catch(e){fermer();throw e}
}
