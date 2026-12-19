import type {Catalog} from '@a2ui/web_core'
import {Comparateur} from './Comparateur'
import {Canevas,type Memoire} from './Canevas'
import {canalLocal} from '../adresse'
import {useEffect,useRef,useState} from 'react'
import type {Projet} from './projet'
import {Signature} from './Icone'
import {nouvelleEsquisse} from './Pages'
import {diffuser,useCanal} from './canal'
import {appeler} from '../rendu/direct'

const cle=canalLocal('shape-bienvenue')
const hote=window.frameElement?.matches('iframe[title="Maquette"]')?window.parent:window
const estCanevas=()=>hote.location.hash==='#canevas'||hote.location.search==='?canevas'
const site='https://bacoco.github.io/Shape/'
export function Bienvenue({projet,catalogue}:{projet:Projet,catalogue:Catalog<any,any>}){
  const {demarrage,pages,active,accueil}=projet.etat
  const [vu,voir]=useState(()=>estCanevas()?null:sessionStorage.getItem(cle))
  const [galerie,montrer]=useState(estCanevas)
  const memoire=useRef<Memoire>({})
  const session=useRef(projet.etat.espace)
  if(session.current!==projet.etat.espace){session.current=projet.etat.espace;memoire.current={}}
  const nombre=pages.length===1&&pages[0].id===accueil?0:pages.length
  const [envoi,patienter]=useState(false)
  const [confirmation,confirmer]=useState(false)
  const premier=useRef<HTMLButtonElement>(null)
  const ouvert=!!demarrage&&vu!==String(demarrage)
  function naviguer(vue:'accueil'|'canevas'|'page',historique=true){
    if(historique){
      const cible=new URL(hote.location.href)
      if(cible.search==='?canevas')cible.search=''
      cible.hash=vue==='canevas'?'canevas':''
      if(vue==='canevas'||estCanevas())hote.history.pushState({shape:vue},'',cible)
      else hote.history.replaceState({shape:vue},'',cible)
    }
    if(vue==='page')sessionStorage.setItem(cle,String(demarrage))
    else sessionStorage.removeItem(cle)
    voir(vue==='page'?String(demarrage):null);montrer(vue==='canevas');confirmer(false)
  }
  const fermer=()=>naviguer('page')
  const ouvrir=()=>naviguer('canevas')
  useEffect(()=>{
    const suivre=()=>naviguer(estCanevas()?'canevas':hote.history.state?.shape==='page'?'page':'accueil',false)
    hote.addEventListener('popstate',suivre)
    return ()=>hote.removeEventListener('popstate',suivre)
  },[demarrage])
  useCanal(m=>{
    if(m.type==='vignettes'&&m.liens!==false&&!(ouvert&&galerie)){
      memoire.current.liens=m.liens
      ouvrir()
    }
    if(m.type==='accueil')naviguer('accueil')
    if(ouvert&&['dessiner','voir-page','editer-page'].includes(m.type))fermer()
  })
  useEffect(()=>{
    if(!ouvert)return
    premier.current?.focus()
    const touche=(e:KeyboardEvent)=>{
      if(e.key!=='Escape')return
      const annuler=document.querySelector<HTMLButtonElement>('.liaison-canevas button[aria-label="Annuler le lien"]')
      if(annuler)annuler.click()
      else fermer()
    }
    window.addEventListener('keydown',touche)
    return ()=>window.removeEventListener('keydown',touche)
  },[ouvert,galerie])
  const nom=pages.find(p=>p.id===active)?.nom
  // Le comparateur appartient à la maquette. Afficher le canevas suspend la comparaison sans perdre le lot.
  if(!ouvert)return <>
    <Comparateur page={active}/>
    {demarrage&&nombre>0?<nav className="retour-canevas" aria-label="Navigation du projet">
      <button onClick={ouvrir}>← Retour au canevas</button>
      <span>{nom}</span>
    </nav>:null}
  </>
  if(galerie)return <div className="bienvenue bienvenue-galerie" role="dialog" aria-modal="true" aria-label="Canevas des pages">
    <Canevas memoire={memoire.current} catalogue={catalogue} retour={()=>naviguer('accueil')} selection={async(active,mode)=>{
      if(!await projet.piloter({active,mode}))throw Error('Écran indisponible.')
      fermer()
    }}/>
  </div>
  async function esquisser(){
    patienter(true)
    try{
      await nouvelleEsquisse(projet,'',page=>diffuser({type:'esquisse',page}))
      fermer()
    }catch(e){projet.dire(String(e))}finally{patienter(false)}
  }
  // Repartir de zéro : le projet actuel part dans les archives, restaurable depuis Pages.
  async function recommencer(){
    patienter(true)
    try{
      await appeler('reinitialiser_projet',{revision:projet.etat.revision,action:'nouveau',surfaceId:active,confirmer:true})
      await projet.piloter()
      fermer()
    }catch(e){projet.dire(String(e))}finally{patienter(false);confirmer(false)}
  }
  return <div className="bienvenue" role="dialog" aria-modal="true" aria-labelledby="bienvenue-titre">
    <div className="bienvenue-paysage">
      <div className="bienvenue-entete">
        <span className="bienvenue-marque"><Signature/>Shape</span>
        <a href={site+'videos/'} target="_blank" rel="noreferrer">Voir les démonstrations ↗</a>
      </div>
      <h1 id="bienvenue-titre">Du croquis à la <em>maquette.</em></h1>
      <p>Décrivez votre idée dans le chat, ajustez chaque écran et partagez un prototype cliquable.</p>
      <div className="bienvenue-actions">
        {nombre>0?<button ref={premier} className="principal" onClick={ouvrir}>Canevas</button>:<button ref={premier} className="principal" onClick={()=>{diffuser({type:'ouvrir-chat'});fermer()}}>Commencer dans le chat</button>}
        <button onClick={fermer}>{nombre&&nom?'Continuer « '+nom+' »':'Continuer'}</button>
      </div>
    </div>
    <div className="bienvenue-corps">
      <div className="bienvenue-outils">
        <h2>Dans l’atelier</h2>
        <button aria-expanded={confirmation} onClick={()=>confirmer(!confirmation)}>＋ Nouveau projet</button>
      </div>
        {projet.erreur&&<p role="alert">{projet.erreur}</p>}
        {confirmation&&<div className="bienvenue-confirmation" role="alertdialog" aria-label="Nouveau projet">
          <p>Le projet actuel ({pages.length} page{pages.length>1?'s':''}) sera archivé. Vous pourrez le rouvrir depuis Pages, section « Nouveau projet et archives ».</p>
          <button className="principal" disabled={envoi} onClick={()=>void recommencer()}>Archiver et recommencer</button>
          <button onClick={()=>confirmer(false)}>Annuler</button>
        </div>}
      <div className="bienvenue-choix">
        <button onClick={()=>{diffuser({type:'ouvrir-chat'});fermer()}}>
          <b>Créer avec le chat</b>
          <span>« Crée cinq pages pour réserver un atelier, de l’accueil à la confirmation. »</span>
          <strong>Ouvrir le chat →</strong>
        </button>
        <button disabled={envoi} onClick={()=>void esquisser()}>
          <b>Dessiner une page</b>
          <span>Tracez les blocs, dictez leur contenu puis déplacez-les à la souris.</span>
          <strong>{envoi?'Ouverture…':'Esquisser une page →'}</strong>
        </button>
        <a href={site+'videos/#comparer'} target="_blank" rel="noreferrer">
          <b>Comparer trois variantes</b>
          <span>Agrandissez chaque proposition et gardez celle qui convient à votre projet.</span>
          <strong>Voir la démo ↗</strong>
        </a>
      </div>
      <p className="bienvenue-mcp">Avec <b>Claude Code</b> ou <b>Codex</b>, pilotez le même projet par MCP. <a href="https://github.com/bacoco/Shape/blob/main/docs/mcp.md" target="_blank" rel="noreferrer">Lire le guide ↗</a></p>
    </div>
  </div>
}
