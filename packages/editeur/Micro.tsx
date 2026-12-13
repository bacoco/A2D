import {Atelier} from '../chatbot/Atelier'
import type {Catalog} from '@a2ui/web_core'
import {usePilotage} from './pilotage'
import './telecommande.css'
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
      window.resizeTo(window.outerWidth,Math.min(screen.availHeight-55,chat?830:540))
  },[chat])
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
      flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
      if(annule)throw Error('Prise annulée.')
      ctx=new AudioContext()
      const analyse=ctx.createAnalyser()
      ctx.createMediaStreamSource(flux).connect(analyse)
      const valeurs=new Uint8Array(analyse.fftSize)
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
        analyse.getByteTimeDomainData(valeurs)
        mesurer(Math.max(...valeurs)-Math.min(...valeurs))
      }
      suivre()
      timer=window.setInterval(suivre,100)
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
  const pret=etat==='Prêt'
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
  return <section className="micro">
    <header><h1><span className="marque">A2</span> Télécommande</h1><span>{surfaceId}</span></header>
    <div className="modes" aria-label="Mode du micro">
      <button disabled={!pret} aria-pressed={!maintien} onClick={()=>basculer(false)}>Continu</button>
      <button disabled={!pret} aria-pressed={maintien} onClick={()=>basculer(true)}>Maintenir</button>
    </div>
    {invitation&&<p role="alert">Démarrage demandé par MCP. Activez le micro pour confirmer.</p>}
    <div className="commande">
      <button className="prise" disabled={!actif&&!pret&&!(maintien&&etat==='Ouverture')} aria-pressed={actif}
        aria-label={maintien?'Maintenir pour parler':actif?'Arrêter et envoyer':'Enregistrer'}
        onPointerDown={e=>{if(maintien&&e.button===0&&e.isPrimary){e.currentTarget.setPointerCapture(e.pointerId);presser()}}}
        onPointerUp={e=>{if(e.isPrimary)relacher()}} onPointerCancel={()=>relacher(true)}
        onLostPointerCapture={()=>relacher(true)}
        onKeyDown={e=>{if(maintien&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)presser()}}}
        onKeyUp={e=>{if(maintien&&[' ','Enter'].includes(e.key)){e.preventDefault();relacher()}}}
        onBlur={()=>relacher(true)}
        onClick={()=>{if(!maintien){if(actif)quitter.current(false);else void lancer()}}}>
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          {actif&&!maintien?<rect x="7" y="7" width="18" height="18" rx="2" fill="currentColor"/>:
            <g stroke="currentColor" fill="none" strokeWidth="2.3" strokeLinecap="round">
              <rect x="11" y="3" width="10" height="17" rx="5"/><path d="M6 14a10 10 0 0 0 20 0M16 24v5M11 29h10"/>
            </g>}
        </svg>
      </button>
      <div><strong role="status">{etat}</strong>
        <div className="minuteur">{temps}</div>
        {actif&&<meter aria-label="Niveau" max="255" value={niveau}/>}
      </div>
    </div>
    {actif&&!maintien&&<button className="pause" onClick={()=>suspendre.current()}>{pause?'Reprendre':'Pause'}</button>}
    {actif&&<button className="abandon" onClick={()=>{tenu.current=false;quitter.current(true)}}>Abandonner</button>}
    <p>{maintien?'Maintenez le micro ou la touche Espace. Relâchez pour envoyer à Albert.':
      actif?'Le carré arrête la prise et envoie le son à Albert.':'Cliquez pour démarrer, puis pour envoyer le son à Albert.'}</p>
    {disponible&&<div className="pli">
      <button className="discussion" aria-expanded={chat} onClick={()=>deplier(!chat)}>Discussion <span>{chat?'−':'+'}</span></button>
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
