import {Roue} from './Roue'
import {niveauSonore,nombre} from './niveaux.mjs'
import {Icone} from './Icone'
import {Atelier} from '../chatbot/Atelier'
import type {Catalog} from '@a2ui/web_core'
import {usePilotage} from './pilotage'
import {Decisions} from './Decisions'
import {ecouter} from './chronologie'
import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'

const maintenant=()=>performance.timeOrigin+performance.now()
export function Micro({catalogue}:{catalogue:Catalog<any,any>}){
  const surfaceId=new URLSearchParams(location.search).get('surface')||'ecran'
  const disponible=!document.documentElement.hasAttribute('data-autonome')
  const [chat,deplier]=useState(new URLSearchParams(location.search).has('discussion'))
  useEffect(()=>{
    function ouvrir(e:MessageEvent){
      if(e.origin===location.origin&&e.source===window.opener&&e.data==='discussion')deplier(true)
    }
    window.addEventListener('message',ouvrir)
    return ()=>window.removeEventListener('message',ouvrir)
  },[])
  useEffect(()=>{
    if(window.opener&&new URLSearchParams(location.search).has('duo'))
      window.resizeTo(window.outerWidth,Math.min(screen.availHeight-55,chat?830:740))
  },[chat])
  const [entrees,lister]=useState<MediaDeviceInfo[]>([])
  const [entree,choisir]=useState('')
  const [disposition,disposer]=useState(()=>localStorage.getItem('presentationMicro')||'centre')
  const [erreurEntree,signalerEntree]=useState('')
  const [autorisation,demander]=useState(false)
  const actualiser=useRef(async()=>{})
  useEffect(()=>{
    const medias=navigator.mediaDevices
    if(!medias)return
    let tour=0
    const lire=async()=>{
      const index=++tour
      try{
        const liste=(await medias.enumerateDevices()).filter(m=>m.kind==='audioinput'&&m.deviceId&&m.deviceId!=='default')
        if(index===tour)lister(liste)
      }catch{if(index===tour)lister([])}
    }
    actualiser.current=lire
    void lire()
    medias.addEventListener('devicechange',lire)
    return ()=>{tour++;medias.removeEventListener('devicechange',lire)}
  },[])
  async function autoriser(){
    demander(true)
    signalerEntree('')
    try{
      const flux=await navigator.mediaDevices.getUserMedia({audio:true})
      try{await actualiser.current()}finally{flux.getTracks().forEach(t=>t.stop())}
    }catch{signalerEntree('Autorisez le microphone dans le navigateur pour voir les entrées.')}
    finally{demander(false)}
  }
  const [maintien,basculer]=useState(false)
  const [invitation,inviter]=useState(false)
  const tenu=useRef(false)
  const occupe=useRef(false)
  const suspendre=useRef<()=>void>(()=>{})
  const [etat,indiquer]=useState('Prêt')
  const [bilan,montrer]=useState<any>()
  const [consigne,preciser]=useState('')
  async function interpreter(){
    indiquer('Interprétation')
    try{
      const r=await appeler('interpreter_prise',{surfaceId,prise:bilan.prise,consigne})
      if(r.operations.length)await appeler('proposer_modifications',{surfaceId,prise:bilan.prise,version:r.version,operations:r.operations})
      montrer({...bilan,...r})
    }catch(e){afficher(String(e))}
    finally{indiquer('Prêt')}
  }
  const [texte,afficher]=useState('')
  const [secondes,duree]=useState(0)
  const [niveau,mesurer]=useState(0)
  const [onde,memoriser]=useState<number[]>([])
  const quitter=useRef<(annuler:boolean)=>void>(()=>{})
  useEffect(()=>{
    const fermer=()=>{tenu.current=false;quitter.current(true)}
    const perte=()=>{if(tenu.current)fermer()}
    window.addEventListener('blur',perte)
    window.addEventListener('pagehide',fermer)
    return ()=>{window.removeEventListener('blur',perte);window.removeEventListener('pagehide',fermer);fermer()}
  },[])
  async function lancer(){
    if(occupe.current||etat!=='Prêt')return
    occupe.current=true
    let annule=false
    quitter.current=()=>{annule=true}
    inviter(false)
    duree(0)
    memoriser([])
    indiquer('Ouverture')
    afficher('');montrer(undefined);preciser('')
    let flux:MediaStream|undefined,ctx:AudioContext|undefined,prise:string|undefined
    let timer:number|undefined
    const liberer=()=>{
      clearInterval(timer)
      flux?.getTracks().forEach(t=>t.stop())
      void ctx?.close()
      mesurer(0)
    }
    const abandonner=async()=>{
      if(prise)await appeler('abandonner_prise',{surfaceId,prise}).catch(()=>{})
    }
    try{
      flux=await navigator.mediaDevices.getUserMedia({audio:{...(entree?{deviceId:{exact:entree}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
      if(annule)throw Error('Prise annulée.')
      signalerEntree('')
      void actualiser.current()
      ctx=new AudioContext()
      const analyse=ctx.createAnalyser()
      ctx.createMediaStreamSource(flux).connect(analyse)
      analyse.fftSize=4096
      let enveloppe=0
      const valeurs=new Float32Array(analyse.fftSize)
      const type=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))
      if(!type)throw Error('Format audio incompatible.')
      const rec=new MediaRecorder(flux,{mimeType:type})
      const blocs:Blob[]=[]
      rec.ondataavailable=e=>blocs.push(e.data)
      prise=(await appeler('demarrer_prise',{surfaceId,debut:maintenant(),type})).prise
      if(annule)throw Error('Prise annulée.')
      const pauses:[number,number][]=[]
      let pause:number|undefined
      let retire=0
      const debut=maintenant()
      rec.start(1000)
      const chronologie=ecouter(surfaceId,prise!,debut)
      suspendre.current=()=>{
        if(rec.state==='recording'){
          pause=maintenant()
          rec.pause()
          flux!.getAudioTracks().forEach(t=>t.enabled=false)
          chronologie.pause(true)
          mesurer(0)
          indiquer('En pause')
        }else if(rec.state==='paused'&&pause!==undefined){
          const fin=maintenant()
          pauses.push([pause,fin])
          retire+=fin-pause
          pause=undefined
          flux!.getAudioTracks().forEach(t=>t.enabled=true)
          rec.resume()
          chronologie.pause(false)
          indiquer('Enregistrement')
        }
      }
      const ref={surfaceId,prise}
      const suivre=()=>{
        if(pause!==undefined)return
        duree(Math.floor((maintenant()-debut-retire)/1000))
        analyse.getFloatTimeDomainData(valeurs)
        const force=niveauSonore(valeurs,enveloppe)
        enveloppe=force
        mesurer(Math.round(255*force))
        memoriser(ancienne=>[force,...ancienne.slice(0,nombre-1)])
      }
      suivre()
      timer=window.setInterval(suivre,1000*analyse.fftSize/ctx.sampleRate)
      quitter.current=annuler=>{
        quitter.current=()=>{}
        suspendre.current=()=>{}
        const fin=maintenant()
        if(pause!==undefined)pauses.push([pause,fin])
        indiquer(annuler?'Abandon':'En cours de transcription')
        const gestes=chronologie.terminer(fin,annuler).then(()=>true,()=>false)
        const abandon=annuler?abandonner():undefined
        rec.onstop=async()=>{
          try{
            if(annuler){await abandon;return}
            if(!await gestes)throw Error('Envoi des gestes impossible.')
            const fichier=new Blob(blocs,{type})
            for(let i=0;i<fichier.size;i+=120000){
              const octets=new Uint8Array(await fichier.slice(i,i+120000).arrayBuffer())
              const data=btoa(Array.from(octets,x=>String.fromCharCode(x)).join(''))
              await appeler('ajouter_audio',{...ref,index:i/120000,data})
            }
            const resultat=await appeler('terminer_prise',{...ref,debut,fin,pauses})
            afficher(resultat.texte)
            montrer({...resultat,prise})
          }catch(e){await abandonner();afficher(String(e))}
          finally{occupe.current=false;indiquer('Prêt')}
        }
        if(rec.state==='inactive')void rec.onstop(new Event('stop'))
        else rec.stop()
        liberer()
      }
      rec.onerror=()=>{quitter.current(true);afficher('Micro interrompu.')}
      flux.getAudioTracks()[0].onended=()=>quitter.current(true)
      indiquer('Enregistrement')
    }catch(e){liberer();await abandonner();occupe.current=false;indiquer('Prêt');if(!annule)afficher('Micro indisponible. '+String(e))}
  }
  const pause=etat==='En pause'
  const actif=etat==='Enregistrement'||pause
  const pret=etat==='Prêt'&&!autorisation
  const mode=maintien?'maintien':'continu'
  usePilotage(surfaceId,{invitation,mode,statut:etat,chat,discussionDisponible:disponible},action=>{
    if(action==='ouvrir_chat'&&disponible)deplier(true)
    else if(action==='fermer_chat')deplier(false)
    else if(action==='demander_micro'&&pret){inviter(true);window.focus()}
    else if(pret&&['continu','maintien'].includes(action))basculer(action==='maintien')
    else if(!maintien&&actif&&action===(pause?'reprendre':'pause'))suspendre.current()
    else if(actif&&(action==='envoyer'||action==='abandonner')){
      tenu.current=false
      quitter.current(action==='abandonner')
    }else throw Error('Commande indisponible dans cet état.')
  })
  function presser(){
    if(!maintien||!pret||tenu.current||occupe.current)return
    tenu.current=true
    void lancer()
  }
  function relacher(annuler=false){
    if(!tenu.current)return
    tenu.current=false
    quitter.current(annuler)
  }
  const temps=[Math.floor(secondes/60),secondes%60].map(n=>String(n).padStart(2,'0')).join(':')
  return <section className="micro" data-disposition={disposition}>
    <header><h1><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28"><path d="M3 12v4M8 7v14M13 3v22M18 10v8M23 6v16" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg> Dictée</h1><span>{surfaceId}</span>
      <select aria-label="Disposition" value={disposition} disabled={!pret} onChange={e=>{
        disposer(e.target.value)
        localStorage.setItem('presentationMicro',e.target.value)
      }}>
        <option value="centre">Micro central</option><option value="console">Console</option><option value="ligne">Bandeau</option>
      </select>
    </header>
    <div className="source">
      <select className="entree" aria-label="Microphone" value={entree} disabled={!pret} onChange={e=>{
        if(e.target.value==='autoriser'){void autoriser();return}
        choisir(e.target.value);signalerEntree('')
      }}>
        <option value="">Micro du système</option>
        {entree&&!entrees.some(m=>m.deviceId===entree)&&<option value={entree}>Micro déconnecté</option>}
        {entrees.map((m,i)=><option key={m.deviceId} value={m.deviceId}>{m.label||'Micro '+(i+1)}</option>)}
        {!entrees.length&&<option value="autoriser">Autoriser l’accès pour lister les micros…</option>}
      </select>
    </div>
    {erreurEntree&&<p role="alert">{erreurEntree}</p>}
    <div className="modes" aria-label="Mode du micro">
      <button disabled={!pret} aria-pressed={!maintien} onClick={()=>basculer(false)}>Continu</button>
      <button disabled={!pret} aria-pressed={maintien} onClick={()=>basculer(true)}>Maintenir</button>
    </div>
    {invitation&&<p role="alert">Démarrage demandé par MCP. Activez le micro pour confirmer.</p>}
    <div className="commande" data-pause={pause} data-actif={actif}>
      <button className="prise" disabled={!actif&&!pret&&!(maintien&&etat==='Ouverture')} aria-pressed={actif}
        aria-label={maintien?'Maintenir pour parler':actif?'Arrêter et envoyer':'Enregistrer'}
        onPointerDown={e=>{if(maintien&&e.button===0&&e.isPrimary){e.currentTarget.setPointerCapture(e.pointerId);presser()}}}
        onPointerUp={e=>{if(e.isPrimary)relacher()}} onPointerCancel={()=>relacher(true)}
        onLostPointerCapture={()=>relacher(true)}
        onKeyDown={e=>{if(maintien&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)presser()}}}
        onKeyUp={e=>{if(maintien&&[' ','Enter'].includes(e.key)){e.preventDefault();relacher()}}}
        onBlur={()=>relacher(true)}
        onClick={()=>{if(!maintien){if(actif)quitter.current(false);else void lancer()}}}>
        <Roue niveaux={onde} active={actif} pause={pause} maintien={maintien}/>
      </button>
      <div className="signal"><strong role="status">{etat}</strong>
        <div className="minuteur">{temps}</div>
        {actif&&<meter aria-label="Niveau" max="255" value={niveau}/>}
      </div>
    </div>
    {actif&&!maintien&&<button className="pause" onClick={()=>suspendre.current()}><Icone nom={pause?'Utiliser':'Pause'}/>{pause?'Reprendre':'Pause'}</button>}
    {actif&&<button className="abandon" onClick={()=>{tenu.current=false;quitter.current(true)}}>Abandonner</button>}
    <p>{maintien?'Maintenez le micro ou Espace. Relâchez pour envoyer à Albert.':
      pause?'Le carré envoie la prise à Albert.':actif?'Le carré envoie la prise à Albert.':'Cliquez, parlez et montrez les objets. Le carré envoie la prise à Albert.'}</p>
    {disponible&&<div className="pli">
      <button className="discussion" aria-expanded={chat} onClick={()=>deplier(!chat)}><Icone nom="Discussion"/>Discussion<Icone nom={chat?"Moins":"Plus"}/></button>
      <div hidden={!chat}><Atelier compact catalogue={catalogue}/></div>
    </div>}
    <output>{texte}</output>
    {bilan&&<div className="segments">
      <h2>Cibles à vérifier</h2>
      {bilan.associations.map((s:any,i:number)=><p key={i}>{s.debut}–{s.fin} ms · {s.texte}
        {s.candidats.map((g:any,j:number)=><strong key={j}> · {g.type==='pointermove'?'Survol · ':''}{g.ms} ms · {g.cible?.id??g.cibles?.map((c:any)=>c.id).join(', ')}</strong>)}
        <br/>{s.question}</p>)}
      <label>Précisions<textarea value={consigne} onChange={e=>preciser(e.target.value)}/></label>
      <button disabled={etat!=='Prêt'} onClick={interpreter}>Interpréter sans appliquer</button>
      <p>{bilan.question}</p>
      {bilan.operations?.map((op:any,i:number)=><p key={i}>{JSON.stringify(op)}</p>)}
    </div>}
    <Decisions surfaceId={surfaceId}/>
  </section>
}
