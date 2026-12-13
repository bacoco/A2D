import {Decisions} from './Decisions'
import {ecouter} from './chronologie'
import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'

const maintenant=()=>performance.timeOrigin+performance.now()
export function Micro(){
  const surfaceId=new URLSearchParams(location.search).get('surface')||'ecran'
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
    const fermer=()=>quitter.current(true)
    window.addEventListener('pagehide',fermer)
    return ()=>{window.removeEventListener('pagehide',fermer);fermer()}
  },[])
  async function lancer(){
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
      const debut=maintenant()
      const terminer=ecouter(surfaceId,prise!,debut)
      rec.start(1000)
      const ref={surfaceId,prise}
      const suivre=()=>{
        duree(Math.floor((maintenant()-debut)/1000))
        analyse.getByteTimeDomainData(valeurs)
        mesurer(Math.max(...valeurs)-Math.min(...valeurs))
      }
      suivre()
      timer=window.setInterval(suivre,100)
      quitter.current=annuler=>{
        quitter.current=()=>{}
        const fin=maintenant()
        indiquer(annuler?'Abandon':'En cours de transcription')
        const gestes=terminer(fin,annuler).then(()=>true,()=>false)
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
            const resultat=await appeler('terminer_prise',{...ref,debut,fin})
            afficher(resultat.texte)
            montrer({...resultat,prise})
          }catch(e){await abandonner();afficher(String(e))}
          finally{indiquer('Prêt')}
        }
        if(rec.state==='inactive')void rec.onstop(new Event('stop'))
        else rec.stop()
        liberer()
      }
      rec.onerror=()=>{quitter.current(true);afficher('Micro interrompu.')}
      flux.getAudioTracks()[0].onended=()=>quitter.current(true)
      indiquer('Enregistrement')
    }catch(e){liberer();await abandonner();indiquer('Prêt');afficher('Micro indisponible. '+String(e))}
  }
  const actif=etat==='Enregistrement'
  return <section className="micro">
    <h1>Micro · {surfaceId}</h1>
    <p role="status">{etat} {actif&&secondes+' s'}</p>
    <button className="prise" disabled={!actif&&etat!=='Prêt'} aria-pressed={actif}
      onClick={()=>actif?quitter.current(false):lancer()}>{actif?'Arrêter et envoyer':'Enregistrer'}</button>
    {actif&&<><meter aria-label="Niveau" max="255" value={niveau}/><button onClick={()=>quitter.current(true)}>Abandonner</button></>}
    <p>À l’arrêt, le serveur envoie le son à Albert pour transcription.</p>
    <output>{texte}</output>
    {bilan&&<div className="segments">
      <h2>Cibles à vérifier</h2>
      {bilan.associations.map((s:any,i:number)=><p key={i}>{s.debut}–{s.fin} ms · {s.texte}
        {s.candidats.map((g:any,j:number)=><strong key={j}> · {g.ms} ms · {g.cible?.id??g.cibles?.map((c:any)=>c.id).join(', ')}</strong>)}
        <br/>{s.question}</p>)}
      <label>Précisions<textarea value={consigne} onChange={e=>preciser(e.target.value)}/></label>
      <button disabled={etat!=='Prêt'} onClick={interpreter}>Interpréter sans appliquer</button>
      <p>{bilan.question}</p>
      {bilan.operations?.map((op:any,i:number)=><p key={i}>{JSON.stringify(op)}</p>)}
    </div>}
    <Decisions surfaceId={surfaceId}/>
  </section>
}
