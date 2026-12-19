import {useEffect,useRef,useState} from 'react'
import {adresse} from '../adresse'
import {appeler,ErreurOutil} from '../rendu/direct'
import {comparaisonExpiree} from '../llm/erreurs.mjs'
import {lotActif,montrer,useComparaison,type Lot,type Proposition} from './comparaison'
import './comparateur.css'

function Miniature({id}:{id:string}){
  const [url,changer]=useState('')
  useEffect(()=>{
    let actif=true
    appeler('image_variante',{id},'/llm').then(r=>{if(actif)changer('data:image/png;base64,'+r.data)}).catch(()=>{if(actif)changer('erreur')})
    return ()=>{actif=false}
  },[id])
  return url&&url!=='erreur'?<img src={url} alt=""/>:<span>{url?'Aperçu indisponible':'Chargement…'}</span>
}
function VueAgrandie({surfaceId,id}:{surfaceId:string,id:string}){
  const [etat,changer]=useState<'chargement'|'pret'|'erreur'>('chargement')
  const src=adresse('/apercu-variante?capture='+encodeURIComponent(surfaceId)+'&essai='+encodeURIComponent(id))
  if(etat==='erreur')return <p role="alert">Aperçu indisponible. Revenez à la comparaison ou <a href={adresse('/')} target="_top">rouvrez Shape</a> si votre connexion a expiré.</p>
  return <>
    {etat==='chargement'&&<p role="status">Chargement de l’aperçu…</p>}
    <iframe title="Tester la proposition" src={src} style={{visibility:etat==='pret'?'visible':'hidden'}} onLoad={e=>{
      try{
        const vue=e.currentTarget.contentDocument
        if(vue?.URL==='about:blank')return
        changer(vue?.documentElement.hasAttribute('data-apercu-variante')?'pret':'erreur')
      }catch{changer('erreur')}
    }}/>
  </>
}
export function Comparateur({page}:{page:string}){
  const lot=useComparaison(page)
  const [avis,notifier]=useState('')
  useEffect(()=>{
    if(!avis)return
    if(lot||page!==avis){notifier('');return}
    const timer=window.setTimeout(()=>notifier(''),12000)
    return ()=>clearTimeout(timer)
  },[page,lot,avis])
  function retirer(){
    // Une réponse tardive ne doit pas fermer une nouvelle comparaison ouverte dans un autre onglet.
    if(lotActif(page)!==lot)return
    montrer(page,'')
    notifier(page)
  }
  if(lot)return <Comparaison key={lot} lot={lot} surfaceId={page} retirer={retirer}/>
  return avis&&avis===page?<aside className="avis-comparaison" role="status">
    <span><strong>La comparaison a expiré.</strong> Votre page est intacte. Utilisez « Proposer 3 variantes » pour recommencer.</span>
    <button onClick={()=>notifier('')} aria-label="Fermer le message">✕</button>
  </aside>:null
}
function Comparaison({lot,surfaceId,retirer}:{lot:string,surfaceId:string,retirer:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const [data,recevoir]=useState<Lot>()
  const [erreur,dire]=useState('')
  const [horsLigne,signaler]=useState(false)
  const [connexionRequise,reconnecter]=useState(false)
  const [attente,patienter]=useState(false)
  const [grand,agrandir]=useState('')
  const [base,choisirBase]=useState('')
  const [source,choisirSource]=useState('')
  const [ligne,selection]=useState(0)
  const fermer=()=>{if(lotActif(surfaceId)===lot)montrer(surfaceId,'')}
  const ref={lot,surfaceId}
  const disponible=!!data
  useEffect(()=>{if(disponible)modal.current?.showModal()},[disponible])
  useEffect(()=>{
    let actif=true,timer:number
    async function lire(){
      try{
        const r:Lot=await appeler('lire_variantes',{lot,surfaceId},'/llm')
        if(actif){recevoir(r);signaler(false);reconnecter(false)}
      }catch(e){
        if(!actif)return
        if(e instanceof Error&&e.message===comparaisonExpiree){retirer();return}
        const expire=e instanceof ErreurOutil&&e.statut===401
        reconnecter(expire);signaler(!expire)
      }
      if(actif)timer=window.setTimeout(lire,1100)
    }
    void lire()
    return ()=>{actif=false;clearTimeout(timer)}
  },[lot,surfaceId])
  async function action(nom:string,args:object){
    if(attente)return
    patienter(true);dire('')
    try{
      const r=await appeler(nom,{...ref,...args},'/llm')
      if(nom==='choisir_variante'){fermer();return}
      if(nom==='proposer_variantes'){montrer(surfaceId,r.lot);return}
      recevoir(r);agrandir('');choisirBase('')
    }catch(e){if(e instanceof ErreurOutil&&e.statut===401)reconnecter(true);else dire((e as Error).message)}
    finally{patienter(false)}
  }
  const incident=connexionRequise?<>Votre connexion a expiré. <a href={adresse('/')} target="_top">Reconnectez-vous à Shape</a> pour reprendre la comparaison.</>:
    horsLigne?'Connexion à la comparaison interrompue. Nouvelle tentative automatique…':null
  if(!data)return <aside className="avis-comparaison" role={incident?'alert':'status'}>
    <span>{incident??'Ouverture des variantes…'}</span>
    <button onClick={fermer} aria-label="Fermer la comparaison">✕</button>
  </aside>
  const cartes=data.propositions
  const pretes=cartes.filter(c=>c.id)
  const selectionnee=pretes.find(c=>c.lettre===grand)
  const id=grand==='O'?data?.original:selectionnee?.id
  const appliquer=(c:Proposition)=><button className="retenir" disabled={attente} onClick={()=>void action('choisir_variante',{id:c.id})}>Choisir {c.lettre}</button>
  const melange=(c:Proposition)=>{
    const autre=pretes.find(p=>p.lettre!==c.lettre)
    if(!autre)return
    modal.current?.querySelectorAll('details').forEach(d=>d.open=false)
    choisirBase(c.lettre);choisirSource(autre.lettre);selection(0);agrandir('')
  }
  const options=(c:Proposition)=><>
    {appliquer(c)}
    <details><summary aria-label={'Options '+c.lettre}>•••</summary>
      <div>
        {c.lettre!=='M'&&<button disabled={attente} onClick={()=>void action('relancer_variante',{lettre:c.lettre})}>Régénérer {c.lettre}</button>}
        <button disabled={attente||pretes.length<2} onClick={()=>melange(c)}>Combiner avec…</button>
        <button disabled={attente||cartes.some(p=>!p.id&&!p.erreur)} onClick={()=>void action('proposer_variantes',{base:c.lettre,demande:'Décline trois variantes de cette proposition.'})}>Décliner en trois</button>
      </div>
    </details>
  </>
  return <dialog ref={modal} className="comparateur" aria-label="Comparer les variantes" onCancel={e=>{e.preventDefault();if(grand)agrandir('');else fermer()}}>
    <div className="comparaison-barre">
      <div><small>{data?.nom}</small><strong>{grand==='O'?'Version originale':selectionnee?selectionnee.lettre+' · '+selectionnee.axe:'Comparer les variantes'}</strong></div>
      {grand?<button onClick={()=>agrandir('')}>← Comparer</button>:<button onClick={()=>agrandir('O')}>Voir l’original</button>}
      <button onClick={fermer} aria-label="Fermer la comparaison" title="Conserver la page actuelle">✕</button>
    </div>
    {incident&&<p role="alert">{incident}</p>}
    {erreur&&<p role="alert">{erreur}</p>}
    {id?<><VueAgrandie key={id} surfaceId={surfaceId} id={id}/>
      <footer>{selectionnee?options(selectionnee):<button onClick={fermer}>Garder l’original</button>}</footer></>:
    <div className="comparaison-contenu">
      {base&&<form onSubmit={e=>{e.preventDefault();void action('combiner_variantes',{base,source,ligne})}}>
        <strong>Garder {base} et reprendre une ligne de</strong>
        <select aria-label="Version source" value={source} onChange={e=>{choisirSource(e.target.value);selection(0)}}>
          {pretes.filter(c=>c.lettre!==base).map(c=><option key={c.lettre}>{c.lettre}</option>)}
        </select>
        <select aria-label="Ligne à reprendre" value={ligne} onChange={e=>selection(Number(e.target.value))}>
          {pretes.find(c=>c.lettre===source)?.lignes?.map((t,i)=><option value={i} key={i}>{i+1}. {t}</option>)}
        </select>
        <button className="retenir" disabled={attente}>Combiner</button>
        <button type="button" onClick={()=>choisirBase('')}>Annuler</button>
      </form>}
      <div className="comparaison-grille">
        {cartes.map(c=><article key={c.lettre}>
          <div className="comparaison-titre"><strong>{c.lettre} · {c.axe}</strong><time>{c.duree} s</time></div>
          {c.id?<button className="vignette" aria-label={'Agrandir '+c.lettre} onClick={()=>agrandir(c.lettre)}>
            <Miniature id={c.id} key={c.id}/><span className="zoom">Agrandir ↗</span>
          </button>:<div className="en-attente" role="status">{!c.erreur&&<progress/>}{c.etape}</div>}
          <p>{c.erreur||c.resume||'Préparation de la proposition…'}</p>
          {c.avis&&<div className="avis-visuel">
            <strong>{c.avis.total===undefined?'Sans note':'Avis IA · '+c.avis.total+' / '+c.avis.maximum}</strong>
            <small> · {c.essais} {c.essais===1?'essai':'essais'}</small>
            {c.avis.total!==undefined&&<small>{c.avis.brief===null?'Brief non vérifiable':'Brief '+c.avis.brief+'/30'} · Charte {c.avis.charte}/25 · Composition {c.avis.composition}/20 · Lisibilité {c.avis.lisibilite}/15 · Cohérence {c.avis.coherence}/10</small>}
            <small>{c.avis.constat}</small>
          </div>}
          {c.proche&&<small>Différenciation insuffisante malgré les corrections.</small>}
          <footer>{c.id?options(c):c.erreur&&c.lettre!=='M'&&<button disabled={attente} onClick={()=>void action('relancer_variante',{lettre:c.lettre})}>Réessayer {c.lettre}</button>}</footer>
        </article>)}
      </div>
      {data&&<div className="comparaison-aide" role="status">{pretes.length} sur {cartes.length} {pretes.length>1?'prêtes':'prête'} · Votre page reste intacte jusqu’au choix.</div>}
    </div>}
  </dialog>
}
