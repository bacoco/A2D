import {apercuAudio,encoder} from './apercuAudio'
import {Roue} from './Roue'
import {niveauSonore,nombre} from './niveaux.mjs'
import {Icone} from './Icone'
import {Atelier} from '../chatbot/Atelier'
import type {Catalog} from '@a2ui/web_core'
import {usePilotage} from './pilotage'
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
  const [maintien,basculer]=useState(true)
  const [invitation,inviter]=useState(false)
  const tenu=useRef('')
  const occupe=useRef(false)
  const suspendre=useRef<()=>void>(()=>{})
  const [etat,indiquer]=useState('Prêt')
  const [direct,activer]=useState(false)
  const [extrait,sousTitre]=useState('')
  const [question,demanderSuite]=useState('')
  const [consigne,preciser]=useState('')
  const [resultat,resumer]=useState('')
  const session=useRef('')
  const precisions=useRef('')
  async function interpreter(reponse=''){
    const prise=session.current
    const consigne=[precisions.current,reponse.trim()&&'Réponse de l’utilisateur — '+reponse.trim()].filter(Boolean).join('\n')
    resumer('')
    indiquer('Analyse de la demande')
    try{
      const r=await appeler('interpreter_prise',{surfaceId,prise,consigne})
      if(!r.operations.length||r.question.trim()){
        const suite=r.question.trim()||'Quel élément voulez-vous modifier et comment ?'
        precisions.current=consigne+'\nQuestion précédente — '+suite
        preciser('')
        deplier(false)
        demanderSuite(suite)
        return
      }
      indiquer('Mise à jour')
      const lot=await appeler('appliquer_dictee',{surfaceId,prise,version:r.version,tour:r.tour})
      demanderSuite('')
      resumer(lot.inchange?'La page correspond déjà à la demande.':'Maquette mise à jour. Vous pouvez annuler dans la maquette.')
    }catch(e){
      if(/modifi|périm|introuvable/i.test(String(e))){
        demanderSuite('')
        resumer('La page ou la prise a changé. Refaites la demande.')
      }else if(/refusée|timeout|fetch|indisponible|sauvegarde|connexion|outil inconnu/i.test(String(e))){
        resumer('Service indisponible. Vérifiez la maquette et la connexion à Albert avant de réessayer.')
      }else{
        deplier(false)
        demanderSuite('Je n’ai pas pu appliquer cette demande. Quel changement précis souhaitez-vous ?')
      }
    }finally{indiquer('Prêt')}
  }
  const [texte,afficher]=useState('')
  const [niveau,mesurer]=useState(0)
  const [onde,memoriser]=useState<number[]>([])
  const quitter=useRef<(annuler:boolean)=>void>(()=>{})
  useEffect(()=>{
    const fermer=()=>{tenu.current='';quitter.current(true)}
    const perte=()=>{if(tenu.current)fermer()}
    window.addEventListener('blur',perte)
    window.addEventListener('pagehide',fermer)
    return ()=>{window.removeEventListener('blur',perte);window.removeEventListener('pagehide',fermer);fermer()}
  },[])
  function nouvelleDemande(){
    demanderSuite('');preciser('');resumer('');afficher('')
    precisions.current=''
    session.current=''
  }
  async function lancer(){
    if(occupe.current||etat!=='Prêt')return
    occupe.current=true
    let annule=false
    quitter.current=()=>{annule=true}
    inviter(false)
    memoriser([])
    indiquer('Ouverture')
    const reponseA=question?session.current:undefined
    if(!reponseA)nouvelleDemande()
    else deplier(false)
    sousTitre('');resumer('')
    let flux:MediaStream|undefined,ctx:AudioContext|undefined,prise:string|undefined
    let apercu:ReturnType<typeof apercuAudio>|undefined
    let timer:number|undefined
    const liberer=()=>{
      apercu?.fermer()
      sousTitre('')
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
      prise=(await appeler('demarrer_prise',{surfaceId,reponseA,debut:maintenant(),type})).prise
      if(annule)throw Error('Prise annulée.')
      const ref={surfaceId,prise:prise!}
      const pauses:[number,number][]=[]
      let pause:number|undefined
      const debut=maintenant()
      rec.start(1000)
      if(direct&&!maintien)try{
        apercu=apercuAudio(flux,type,ref,t=>sousTitre(ancien=>(ancien+' '+t).trim().slice(-160)))
      }catch{sousTitre('Aperçu indisponible. La prise continue.')}
      const chronologie=ecouter(surfaceId,prise!,debut)
      suspendre.current=()=>{
        if(rec.state==='recording'){
          pause=maintenant()
          rec.pause()
          apercu?.suspendre()
          flux!.getAudioTracks().forEach(t=>t.enabled=false)
          chronologie.pause(true)
          mesurer(0)
          indiquer('En pause')
        }else if(rec.state==='paused'&&pause!==undefined){
          const fin=maintenant()
          pauses.push([pause,fin])
          pause=undefined
          flux!.getAudioTracks().forEach(t=>t.enabled=true)
          rec.resume()
          apercu?.commencer()
          chronologie.pause(false)
          indiquer('Enregistrement')
        }
      }
      const suivre=()=>{
        if(pause!==undefined)return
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
              const data=encoder(octets)
              await appeler('ajouter_audio',{...ref,index:i/120000,data})
            }
            const resultat=await appeler('terminer_prise',{...ref,debut,fin,pauses})
            session.current=prise!
            precisions.current=''
            preciser('')
            afficher(resultat.texte)
            await interpreter()
          }catch{await abandonner();afficher('La transcription est indisponible. Vérifiez l’accès à Albert et réessayez.')}
          finally{occupe.current=false;indiquer('Prêt')}
        }
        if(rec.state==='inactive')void rec.onstop(new Event('stop'))
        else rec.stop()
        liberer()
      }
      rec.onerror=()=>{quitter.current(true);afficher('Micro interrompu.')}
      flux.getAudioTracks()[0].onended=()=>quitter.current(true)
      indiquer('Enregistrement')
    }catch(e){
      liberer();await abandonner();occupe.current=false;indiquer('Prêt')
      if(!annule&&String(e).includes('a changé')){nouvelleDemande();resumer('La page a changé. Refaites la demande.')}
      else if(!annule)afficher(String(e).includes('prise est en cours')?'Une prise est déjà en cours.':'Micro indisponible. Vérifiez les autorisations et la connexion.')}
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
    else if(actif&&((action==='envoyer'&&!maintien)||action==='abandonner')){
      tenu.current=''
      quitter.current(action==='abandonner')
    }else throw Error('Commande indisponible dans cet état.')
  })
  function presser(geste:string){
    if(!maintien||!pret||tenu.current||occupe.current)return
    tenu.current=geste
    void lancer()
  }
  function relacher(geste:string,annuler=false){
    if(!geste||tenu.current!==geste)return
    tenu.current=''
    quitter.current(annuler)
  }
  return <section className="micro" data-disposition={disposition}>
    <header><h1><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28"><path d="M3 12v4M8 7v14M13 3v22M18 10v8M23 6v16" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg> Dictée</h1><span>{surfaceId}</span>
      <div className="choix"><select aria-label="Disposition" value={disposition} disabled={!pret} onChange={e=>{
        disposer(e.target.value)
        localStorage.setItem('presentationMicro',e.target.value)
      }}>
        <option value="centre">Micro central</option><option value="console">Console</option><option value="ligne">Bandeau</option>
      </select></div>
    </header>
    <div className="choix source">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2">
        <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>
      </svg>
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
        aria-label={maintien?(question?'Maintenir pour répondre':'Maintenir pour parler'):actif?'Arrêter et envoyer':question?'Répondre au micro':'Enregistrer'}
        onPointerDown={e=>{if(maintien&&e.button===0&&e.isPrimary&&!tenu.current){e.currentTarget.setPointerCapture(e.pointerId);presser('p'+e.pointerId)}}}
        onPointerUp={e=>{relacher('p'+e.pointerId)}} onPointerCancel={e=>relacher('p'+e.pointerId,true)}
        onLostPointerCapture={e=>relacher('p'+e.pointerId,true)}
        onKeyDown={e=>{if(maintien&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)presser(e.key)}}}
        onKeyUp={e=>{if(maintien&&[' ','Enter'].includes(e.key)){e.preventDefault();relacher(e.key)}}}
        onBlur={()=>relacher(tenu.current,true)}
        onClick={()=>{if(!maintien){if(actif)quitter.current(false);else void lancer()}}}>
        <Roue niveaux={onde} active={actif} pause={pause} maintien={maintien}/>
      </button>
      <div className="signal"><strong role="status">{etat}</strong>
        {actif&&<meter aria-label="Niveau" max="255" value={niveau}/>}
      </div>
    </div>
    {actif&&!maintien&&<button className="pause" onClick={()=>suspendre.current()}><Icone nom={pause?'Utiliser':'Pause'}/>{pause?'Reprendre':'Pause'}</button>}
    {actif&&<button className="abandon" onClick={()=>{tenu.current='';quitter.current(true)}}>Abandonner</button>}
    {pret&&!maintien&&<label className="direct"><input type="checkbox" checked={direct} onChange={e=>activer(e.target.checked)}/> Aperçu en direct · extraits envoyés à Albert</label>}
    {!texte&&((pret&&!chat)||actif)&&<p>{actif&&direct&&!maintien?'Aperçu en cours avec Albert. ':''}{maintien&&actif?'Relâchez pour envoyer à Albert.':maintien?'Maintenez le micro pour parler. Relâchez pour envoyer.':
      actif?'Appuyez sur le carré pour envoyer à Albert.':'Parlez et montrez les objets. Appuyez sur le carré pour appliquer.'}</p>}
    <output aria-live="polite">{extrait||(question&&chat?'Micro · réponse à la question en attente':texte)}</output>
    {resultat&&<p role="status">{resultat}</p>}
    {question&&!chat&&<form className="precision" onSubmit={async e=>{
      e.preventDefault()
      if(pret&&!occupe.current&&consigne.trim()){
        occupe.current=true
        try{await interpreter(consigne)}finally{occupe.current=false}
      }
    }}>
      <label>{question}
        <small>{maintien?'Maintenez le micro pour répondre ou écrivez ici.':'Cliquez sur le micro pour répondre ou écrivez ici.'}</small><input aria-label="Votre réponse" required maxLength={Math.max(0,5960-precisions.current.length)}
        value={consigne} disabled={!pret} placeholder="Votre réponse" onChange={e=>preciser(e.target.value)}/></label>
      <button disabled={!pret||!consigne.trim()}>Envoyer</button>
      <button type="button" className="nouvelle" disabled={!pret} onClick={nouvelleDemande}>Nouvelle demande</button>
    </form>}
    {disponible&&<div className="pli">
      <button className="discussion" aria-expanded={chat} onClick={()=>deplier(!chat)}><Icone nom="Discussion"/>Discussion<Icone nom={chat?"Moins":"Plus"}/></button>
      <div hidden={!chat}><Atelier compact catalogue={catalogue}/></div>
    </div>}
  </section>
}
