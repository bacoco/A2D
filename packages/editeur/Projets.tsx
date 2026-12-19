import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import {Icone,Signature} from './Icone'
import type {Archive,Projet} from './projet'

type Action='aide'|'nouveau'|'renommer'|Archive
type Props={projet:Projet,liste:boolean,accueil:()=>void,projets:()=>void,canevas:()=>void,chat:()=>void,continuer:()=>void,
  creation:boolean,acquitter:()=>void}
const site='https://bacoco.github.io/Shape/'
const date=(a:Archive)=>new Date(a.date).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'})
function compte(pages:number,esquisses?:number){
  const n=(v:number,nom:string)=>v+' '+nom+(v!==1?'s':'')
  if(!pages)return 'Aucune page'
  if(esquisses===undefined||!esquisses)return n(pages,'page')
  const reste=pages-esquisses
  return n(esquisses,'esquisse')+(reste?' · '+reste+(reste===1?' autre page':' autres pages'):'')
}

export function Projets({projet,liste,accueil,projets,canevas,chat,continuer,creation,acquitter}:Props){
  const {etat}=projet
  const pages=etat.pages.filter(p=>p.id!==etat.accueil)
  const vide=!pages.length,archives=etat.archives??[]
  const titre=etat.nomProjet||'Projet en cours'
  const [dialogue,choisir]=useState<{action:Action,revision:number}>()
  const [erreur,dire]=useState('')
  const [envoi,patienter]=useState(false)
  const modal=useRef<HTMLDialogElement>(null)
  const premier=useRef<HTMLButtonElement>(null)
  const action=dialogue?.action
  const archive=typeof action==='object'?action:undefined
  const renommer=action==='renommer'
  function ouvrir(action:Action){
    if(envoi)return
    dire('')
    choisir({action,revision:etat.revision})
  }
  useEffect(()=>{premier.current?.focus({preventScroll:true})},[liste])
  useEffect(()=>{if(creation){ouvrir('nouveau');acquitter()}},[creation])
  useEffect(()=>{if(dialogue)modal.current?.showModal()},[dialogue])
  async function valider(form:HTMLFormElement){
    if(envoi||!dialogue)return
    const nomProjet=String(new FormData(form).get('nom')??'').trim()
    if(renommer&&!nomProjet){dire('Saisissez un nom pour ce projet.');return}
    const {revision}=dialogue
    if(revision!==etat.revision){dire('Le projet a changé. Fermez cette fenêtre et recommencez.');return}
    dire('');patienter(true)
    try{
      if(renommer){
        await appeler('valider_plan',{nomProjet,revision,pages:[],liens:etat.liens})
      }else if(!archive&&vide&&!etat.nomProjet){
        if(nomProjet)await appeler('valider_plan',{nomProjet,revision,pages:[],liens:etat.liens})
      }else{
        await appeler('reinitialiser_projet',{revision,action:archive?'archive':'nouveau',archive:archive?.id,
          surfaceId:etat.active,confirmer:true,...nomProjet&&{nomProjet}})
      }
      const apres=await projet.piloter()
      choisir(undefined)
      if(!renommer){
        if(archive&&apres?.pages.some(p=>p.id!==apres.accueil))canevas()
        else chat()
      }
    }catch{dire('Impossible d’enregistrer ce changement. Vérifiez la connexion puis réessayez.')}
    finally{patienter(false)}
  }
  const aide=<button className="aide-projets" onClick={()=>ouvrir('aide')}>Aide</button>
  const nouveau=<button ref={premier} className="principal" onClick={()=>ouvrir('nouveau')}><Icone nom="Plus"/>Nouveau projet</button>
  const archiver=!vide||!!etat.nomProjet
  return <div key={liste?'projets':'accueil'} className="bienvenue" role="dialog" aria-modal="true" aria-labelledby="bienvenue-titre">
    <div className={'bienvenue-paysage'+(liste?' liste-projets':'')}>
      <div className="bienvenue-entete">
        {liste?<button className="aide-projets" onClick={accueil}><Icone nom="Gauche"/>Accueil</button>:<span className="bienvenue-marque"><Signature/>Shape</span>}
        {aide}
      </div>
      <h1 id="bienvenue-titre">{liste?<>Mes <em>projets.</em></>:<>De l’idée à la <em>maquette.</em></>}</h1>
      {!liste&&<p>Décrivez votre idée dans le chat. Shape crée les pages de votre projet.</p>}
      <div className="bienvenue-actions">
        {nouveau}
        {!liste&&<button onClick={projets}><Icone nom="Structure"/>Mes projets</button>}
      </div>
    </div>
    <div className="bienvenue-corps">
      {projet.erreur&&<p role="alert">{projet.erreur}</p>}
      <div className="ligne-projet">
        <button className="ouvrir-projet" onClick={vide?chat:canevas}>
          <span className="symbole-projet"><Icone nom="Structure"/></span>
          <span><b>{titre}</b><span>{compte(pages.length,pages.filter(p=>p.id.startsWith('esquisse_')).length)}</span></span>
          <strong>{vide?'Ouvrir le chat':'Ouvrir le canevas'} <Icone nom="Droite"/></strong>
        </button>
        {etat.nomProjet!==undefined&&<button className="renommer-projet" onClick={()=>ouvrir('renommer')}>Renommer</button>}
      </div>
      {!liste&&!vide&&<div className="suite-projet">
        <button onClick={continuer}>Continuer la dernière page</button>
        <button onClick={chat}><Icone nom="Discussion"/>Ouvrir le chat</button>
      </div>}
      {liste&&<section className="archives-projets">
        <h2>Projets archivés</h2>
        {!archives.length&&<p>Quand vous commencerez un autre projet, vous retrouverez le précédent ici.</p>}
        {archives.map(a=><div key={a.id} className="ligne-projet">
          <button className="ouvrir-projet" onClick={()=>ouvrir(a)}>
            <span className="symbole-projet"><Icone nom="Structure"/></span>
            <span><b>{a.nomProjet||'Projet du '+date(a)}</b><span>{compte(a.pages??a.total,a.esquisses)}{a.nomProjet?' · '+date(a):''}</span></span>
            <strong>Ouvrir l’archive <Icone nom="Droite"/></strong>
          </button>
        </div>)}
      </section>}
    </div>
    {dialogue&&<dialog ref={modal} aria-labelledby="titre-action" className="dialogue-projet"
      onCancel={e=>{e.preventDefault();if(!envoi)choisir(undefined)}}>
      {action==='aide'?<>
        <h2 id="titre-action">Aide</h2>
        <p>Choisissez « Nouveau projet » pour créer vos premières pages dans le chat. Dans « Mes projets », cliquez sur le nombre d’esquisses pour ouvrir le canevas.</p>
        <a href={site+'videos/'} target="_blank" rel="noreferrer">Voir les démonstrations ↗</a>
        <a href={site+'canevas/'} target="_blank" rel="noreferrer">Utiliser le canevas ↗</a>
        <a href="https://github.com/bacoco/Shape/blob/main/docs/mcp.md" target="_blank" rel="noreferrer">Piloter Shape par MCP ↗</a>
        <button onClick={()=>choisir(undefined)}>Fermer</button>
      </>:<form onSubmit={e=>{e.preventDefault();void valider(e.currentTarget)}}>
        <h2 id="titre-action">{archive?'Ouvrir ce projet ?':renommer?'Renommer le projet':'Nouveau projet'}</h2>
        {archive?<p>{archive.nomProjet||'Projet du '+date(archive)} · {compte(archive.pages??archive.total,archive.esquisses)}</p>:
          etat.nomProjet!==undefined&&<label>Nom du projet{!renommer&&' (facultatif)'}
            <input name="nom" maxLength={120} required={renommer} autoFocus disabled={envoi} defaultValue={renommer?etat.nomProjet:''} placeholder="Ex. Atelier du port"/>
          </label>}
        {!renommer&&<p>{(archive||archiver)&&<>Le projet actuel sera archivé dans « Mes projets ». </>}{!archive&&'Vous pourrez décrire votre projet dans le chat.'}</p>}
        {erreur&&<p role="alert">{erreur}</p>}
        <div><button type="button" disabled={envoi} onClick={()=>choisir(undefined)}>Annuler</button>
          <button type="submit" className="principal" disabled={envoi}>{envoi?'Enregistrement…':archive?'Ouvrir ce projet':renommer?'Enregistrer':archiver?'Archiver et commencer':'Commencer'}</button>
        </div>
      </form>}
    </dialog>}
  </div>
}
