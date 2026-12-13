import {Roue,Traitement} from './Roue'
import {niveauSonore,nombre} from './niveaux.mjs'
import {Icone} from './Icone'
import {Atelier} from '../chatbot/Atelier'
import type {Catalog} from '@a2ui/web_core'
import {usePilotage} from './pilotage'
import {ecouter} from './chronologie'
import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'

function encoder(octets:Uint8Array){
  return btoa(Array.from(octets,x=>String.fromCharCode(x)).join(''))
}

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
  const [defaut,nommer]=useState('')
  const [entrees,lister]=useState<MediaDeviceInfo[]>([])
  const [entree,choisir]=useState(()=>localStorage.getItem('microChoisi')||'')
  const reserve=useRef<MediaStream|undefined>(undefined)
  const [chaud,signalerVeille]=useState(false)
  const generation=useRef(0)
  const enOuverture=useRef(false)
  const ouvrirEntree=(entree:string)=>navigator.mediaDevices.getUserMedia({audio:{...(entree?{deviceId:{exact:entree}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  function couper(){
    generation.current++
    enOuverture.current=false
    reserve.current?.getTracks().forEach(t=>t.stop())
    reserve.current=undefined
    signalerVeille(false)
    demander(false)
  }
  async function preparer(source=entree){
    if(reserve.current||enOuverture.current)return
    enOuverture.current=true
    const tour=++generation.current
    demander(true)
    signalerEntree('')
    try{
      const flux=await ouvrirEntree(source)
      if(tour!==generation.current){flux.getTracks().forEach(t=>t.stop());return}
      sessionStorage.removeItem('microCoupe')
      reserve.current=flux
      flux.getAudioTracks()[0].addEventListener('ended',()=>{
        if(reserve.current===flux){tenu.current='';quitter.current(true);couper();signalerEntree('Micro déconnecté. Choisissez une entrée.')}
      })
      signalerVeille(true)
      void actualiser.current()
    }catch{if(tour===generation.current)signalerEntree('Ouverture impossible. Vérifiez le micro et son autorisation.')}
    finally{if(tour===generation.current){enOuverture.current=false;demander(false)}}
  }
  useEffect(()=>{
    async function anticiper(){
      const tour=generation.current
      if(sessionStorage.getItem('microCoupe')||reserve.current)return
      try{
        const permission=await navigator.permissions.query({name:'microphone' as PermissionName})
        if(permission.state==='granted'&&tour===generation.current)await preparer()
      }catch{} // L'activation manuelle reste disponible.
    }
    void anticiper()
    const retour=(e:PageTransitionEvent)=>{if(e.persisted)void anticiper()}
    window.addEventListener('pageshow',retour)
    return ()=>window.removeEventListener('pageshow',retour)
  },[entree])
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
        const appareils=await medias.enumerateDevices()
        if(index===tour)nommer(appareils.find(m=>m.kind==='audioinput'&&m.deviceId==='default')?.label??'')
        const liste=appareils.filter(m=>m.kind==='audioinput'&&m.deviceId&&m.deviceId!=='default')
        if(index===tour)lister(liste)
      }catch{if(index===tour)lister([])}
    }
    actualiser.current=lire
    void lire()
    medias.addEventListener('devicechange',lire)
    return ()=>{tour++;medias.removeEventListener('devicechange',lire)}
  },[])
  async function autoriser(){
    generation.current++
    demander(true)
    signalerEntree('')
    try{
      const flux=await navigator.mediaDevices.getUserMedia({audio:true})
      try{await actualiser.current()}finally{flux.getTracks().forEach(t=>t.stop())}
    }catch{signalerEntree('Autorisez le microphone dans le navigateur pour voir les entrées.')}
    finally{demander(false)}
  }
  const [invitation,inviter]=useState(false)
  const tenu=useRef('')
  const occupe=useRef(false)
  const [etat,indiquer]=useState('Prêt')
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
      resumer(lot.inchange?'Aucun changement appliqué.':'Maquette mise à jour. Vous pouvez annuler dans la maquette.')
    }catch(e){
      if(String(e).includes('Réponse du modèle invalide')){
        deplier(false)
        demanderSuite('Je n’ai pas pu interpréter la commande. Pouvez-vous la reformuler ?')
      }else if(/modifi|périm|introuvable/i.test(String(e))){
        demanderSuite('')
        resumer('La page ou la prise a changé. Refaites la demande.')
      }else if(/refusée|timeout|fetch|indisponible|sauvegarde|connexion|outil inconnu/i.test(String(e))){
        resumer('Service indisponible. Vérifiez la maquette et la connexion au modèle avant de réessayer.')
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
    const fermerPage=()=>{fermer();couper()}
    window.addEventListener('pagehide',fermerPage)
    return ()=>{window.removeEventListener('blur',perte);window.removeEventListener('pagehide',fermerPage);fermerPage()}
  },[])
  function nouvelleDemande(){
    demanderSuite('');preciser('');resumer('');afficher('')
    precisions.current=''
    session.current=''
  }
  async function lancer(){
    const flux=reserve.current
    if(!flux?.active||occupe.current||etat!=='Prêt')return
    occupe.current=true
    inviter(false)
    memoriser([])
    const reponseA=question?session.current:undefined
    if(!reponseA)nouvelleDemande()
    else {deplier(false);afficher('')}
    resumer('')
    let ctx:AudioContext|undefined,prise:string|undefined
    let timer:number|undefined, enregistreur:MediaRecorder|undefined, ouverture:Promise<string>|undefined
    const liberer=()=>{
      clearInterval(timer)
      if(enregistreur?.state==='recording')enregistreur.stop()
      flux.getAudioTracks().forEach(t=>{t.onended=null})
      void ctx?.close()
      mesurer(0)
    }
    const abandonner=async()=>{
      if(prise)await appeler('abandonner_prise',{surfaceId,prise}).catch(()=>{})
    }
    try{
      const type=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))
      if(!type)throw Error('Format audio incompatible.')
      const rec=enregistreur=new MediaRecorder(flux,{mimeType:type})
      const blocs:Blob[]=[]
      rec.ondataavailable=e=>blocs.push(e.data)
      const debut=maintenant()
      rec.start(1000)
      ctx=new AudioContext()
      const analyse=ctx.createAnalyser()
      ctx.createMediaStreamSource(flux).connect(analyse)
      analyse.fftSize=4096
      let enveloppe=0,sonDetecte=false
      const valeurs=new Float32Array(analyse.fftSize)
      const depart=ouverture=appeler('demarrer_prise',{surfaceId,reponseA,debut,type}).then(r=>r.prise as string)
      const chronologie=ecouter(surfaceId,depart,debut)
      let fini=false
      void depart.then(id=>{
        prise=id
      },e=>{
        if(!fini)quitter.current(true)
        if(String(e).includes('a changé')){nouvelleDemande();resumer('La page a changé. Refaites la demande.')}
        else afficher(String(e).includes('prise est en cours')?'Une prise est déjà en cours.':'Démarrage impossible. Vérifiez la connexion à la maquette.')
      })
      const suivre=()=>{
        analyse.getFloatTimeDomainData(valeurs)
        const force=niveauSonore(valeurs,enveloppe)
        if(force>0)sonDetecte=true
        enveloppe=force
        mesurer(Math.round(255*force))
        memoriser(ancienne=>[force,...ancienne.slice(0,nombre-1)])
      }
      suivre()
      timer=window.setInterval(suivre,1000*analyse.fftSize/ctx.sampleRate)
      quitter.current=annuler=>{
        fini=true
        quitter.current=()=>{}
        const fin=maintenant()
        const duree=fin-debut
        if(!annuler&&(duree<250||!sonDetecte)){
          annuler=true
          afficher(duree<250?'Appui trop court. Maintenez le micro pendant toute la phrase, puis relâchez.':'Aucun son détecté. Vérifiez le micro sélectionné et réessayez.')
        }
        indiquer(annuler?'Abandon':'En cours de transcription')
        const gestes=chronologie.terminer(fin,annuler).then(()=>true,()=>false)

        const abandon=annuler?(prise?abandonner():depart.then(abandonner,()=>{})):undefined
        rec.onstop=async()=>{
          try{
            const id=await depart.catch(()=>undefined)
            if(!id)return
            if(annuler){await abandon;return}
            const ref={surfaceId,prise:id}
            if(!await gestes)throw Error('Envoi des gestes impossible.')
            const fichier=new Blob(blocs,{type})
            for(let i=0;i<fichier.size;i+=120000){
              const octets=new Uint8Array(await fichier.slice(i,i+120000).arrayBuffer())
              const data=encoder(octets)
              await appeler('ajouter_audio',{...ref,index:i/120000,data})
            }
            const resultat=await appeler('terminer_prise',{...ref,debut,fin,pauses:[]})
            session.current=prise!
            precisions.current=''
            preciser('')
            afficher(resultat.texte)
            await interpreter()
          }catch(e){
            await abandonner()
            afficher(/Aucun segment/.test(String(e))?'Aucune parole reconnue. Maintenez le micro et répétez la phrase.':
              /gestes/.test(String(e))?'Envoi des gestes impossible. Vérifiez la connexion à la maquette.':
              'La transcription est indisponible. Vérifiez l’accès à Albert et réessayez.')
          }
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
      liberer()
      if(ouverture)prise=await ouverture.catch(()=>undefined)
      await abandonner()
      occupe.current=false;indiquer('Prêt')
      if(String(e).includes('a changé')){nouvelleDemande();resumer('La page a changé. Refaites la demande.')}
      else afficher(String(e).includes('prise est en cours')?'Une prise est déjà en cours.':'Micro indisponible. Vérifiez les autorisations et la connexion.')}
  }
  const actif=etat==='Enregistrement'
  const traitement=['En cours de transcription','Analyse de la demande','Mise à jour'].includes(etat)
  const pret=etat==='Prêt'&&!autorisation
  const statut=etat!=='Prêt'?etat:autorisation?'Ouverture':chaud?'Prêt':'Micro coupé'
  const mode='maintien'
  usePilotage(surfaceId,{invitation,mode,statut,chat,discussionDisponible:disponible},action=>{
    if(action==='ouvrir_chat'&&disponible)deplier(true)
    else if(action==='fermer_chat')deplier(false)
    else if(action==='demander_micro'&&pret){inviter(true);window.focus()}
    else if(pret&&action==='maintien')return
    else if(actif&&action==='abandonner'){
      tenu.current=''
      quitter.current(true)
    }else throw Error('Commande indisponible dans cet état.')
  })
  function presser(geste:string){
    if(!chaud||!pret||tenu.current||occupe.current)return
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
    <div className="entrees">
    <div className="choix source">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2">
        <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>
      </svg>
      <select className="entree" aria-label="Microphone" value={entree} disabled={!pret} onChange={e=>{
        if(e.target.value==='autoriser'){void autoriser();return}
        const garder=!!reserve.current
        couper()
        if(garder)void preparer(e.target.value)
        localStorage.setItem('microChoisi',e.target.value)
        choisir(e.target.value);signalerEntree('')
      }}>
        <option value="">{defaut||'Micro du système'}</option>
        {entree&&!entrees.some(m=>m.deviceId===entree)&&<option value={entree}>Micro déconnecté</option>}
        {entrees.map((m,i)=><option key={m.deviceId} value={m.deviceId}>{m.label||'Micro '+(i+1)}</option>)}
        {!entrees.length&&<option value="autoriser">Autoriser l’accès pour lister les micros…</option>}
      </select>
    </div>
    <button className="veille" aria-pressed={chaud} disabled={!chaud&&!pret} onClick={()=>{
      if(!chaud){void preparer();return}
      sessionStorage.setItem('microCoupe','1')
      tenu.current=''
      quitter.current(true)
      couper()
    }}
      title={chaud?'Couper le micro et abandonner la prise en cours':'Garder le micro ouvert entre les prises, sans enregistrer'}>
      {chaud?'Couper':autorisation?'Ouverture…':'Activer'}
    </button>
    </div>
    {erreurEntree&&<p role="alert">{erreurEntree}</p>}
    {invitation&&<p role="alert">Démarrage demandé par MCP. Activez le micro pour confirmer.</p>}
    <div className="commande" data-actif={actif}>
      <button className="prise" disabled={!chaud||(!actif&&!pret)} aria-pressed={actif} aria-busy={traitement}
        aria-label={traitement?etat:question?'Maintenir pour répondre':'Maintenir pour parler'}
        onPointerDown={e=>{if(e.button===0&&e.isPrimary&&!tenu.current){e.currentTarget.setPointerCapture(e.pointerId);presser('p'+e.pointerId)}}}
        onPointerUp={e=>{relacher('p'+e.pointerId)}} onPointerCancel={e=>relacher('p'+e.pointerId,true)}
        onLostPointerCapture={e=>relacher('p'+e.pointerId,true)}
        onKeyDown={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)presser(e.key)}}}
        onKeyUp={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();relacher(e.key)}}}
        onBlur={()=>relacher(tenu.current,true)}
        >
        {traitement?<Traitement/>:<Roue niveaux={onde} active={actif}/>}
      </button>
      <div className="signal"><strong role="status">{statut}</strong>
        {actif&&<meter aria-label="Niveau" max="255" value={niveau}/>}
      </div>
    </div>
    {actif&&<button className="abandon" onClick={()=>{tenu.current='';quitter.current(true)}}>Abandonner</button>}
    {!texte&&(pret||actif)&&<p>{!chaud?'Activez le micro pour parler.':actif?'Relâchez pour envoyer à Albert.':'Maintenez le micro pour parler. Relâchez pour envoyer.'}</p>}
    <output aria-live="polite">{question&&chat?'Micro · réponse à la question en attente':texte}</output>
    {resultat&&<p role="status">{resultat}</p>}
    {question&&!chat&&<form className="precision" onSubmit={async e=>{
      e.preventDefault()
      if(pret&&!occupe.current&&consigne.trim()){
        occupe.current=true
        try{await interpreter(consigne)}finally{occupe.current=false}
      }
    }}>
      <label>{question}
        <small>Maintenez le micro pour répondre ou écrivez ici.</small><input aria-label="Votre réponse" required maxLength={Math.max(0,5960-precisions.current.length)}
        value={consigne} disabled={!pret} placeholder="Votre réponse" onChange={e=>preciser(e.target.value)}/></label>
      <button disabled={!pret||!consigne.trim()}>Envoyer</button>
      <button type="button" className="nouvelle" disabled={!pret} onClick={nouvelleDemande}>Nouvelle demande</button>
    </form>}
    {disponible&&<div className="pli">
      <button className="discussion" aria-label="Discussion" title="Discussion et options" aria-expanded={chat} onClick={()=>deplier(!chat)}><Icone nom={chat?"Moins":"Discussion"}/></button>
      <Atelier compact discussion={chat} ouvrir={()=>deplier(true)} catalogue={catalogue}/>
    </div>}
  </section>
}
