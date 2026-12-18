import {useEffect,useState} from 'react'
import {appeler} from '../rendu/direct'
import type {Projet} from './projet'
import type {Ancre,Note} from '../export/CommentairesLecteur'

type Retour=Note&{instantane:string,revisionProjet:number,traite:boolean,etat:string,cible?:Ancre,rattachement?:Ancre}
export function CommentairesPartages({projet,transmettre}:{projet:Projet,transmettre:(cible:Ancre,texte:string)=>Promise<void>}){
  const [retours,recevoir]=useState<Retour[]>([])
  const [erreur,dire]=useState('')
  const [attente,patienter]=useState(false)
  const [rattachement,choisir]=useState<string>()
  const [page,ouvrir]=useState('')
  const [elements,lister]=useState<{id:string,nom:string}[]>([])
  const [version,versionner]=useState<number>()
  const [element,viser]=useState('')
  async function agir(f:()=>Promise<void>){
    patienter(true);dire('')
    try{await f()}catch(e){dire(e instanceof Error?e.message:String(e))}finally{patienter(false)}
  }
  const lire=()=>appeler('lire_commentaires_partages',{}).then(recevoir)
  useEffect(()=>{void agir(lire)},[projet.etat.espace])
  async function importer(f:File){
    if(f.size>200000)throw Error('Fichier de commentaires trop volumineux.')
    const donnees=JSON.parse(await f.text())
    recevoir(await appeler('importer_commentaires_partages',donnees))
  }
  async function choisirPage(id:string){
    ouvrir(id);viser('');lister([]);versionner(undefined)
    if(!id)return
    const [surface,contexte]=await Promise.all([appeler('lire_surface',{surfaceId:id}),appeler('lire_contexte',{surfaceId:id})])
    lister(surface.components.map((e:any)=>({id:e.id,nom:e.libelle??e.titre??e.component})));versionner(contexte.version)
  }
  return <details className="commentaires-partages"><summary>Commentaires partagés · {retours.length}</summary>
    <fieldset disabled={attente}>
      <label>Importer les commentaires du lecteur<input type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void agir(()=>importer(f))}}/></label>
      <button onClick={()=>void agir(lire)}>Actualiser les cibles</button>
      {retours.map(n=><article key={n.id}>
        <p><strong>{n.traite?'Classé':'À traiter'}</strong> · {n.etat}</p>
        <p>{n.texte}</p><small>Origine : {n.ancre.page}/{n.ancre.composant} · v{n.ancre.version} · {n.ancre.nom}</small>
        {n.cible&&<small>Cible : {n.cible.page}/{n.cible.composant} · v{n.cible.version}</small>}
        <button onClick={()=>void agir(async()=>recevoir(await appeler('traiter_commentaire_partage',{id:n.id,traite:!n.traite})))}>{n.traite?'Rouvrir':'Classer'}</button>
        <button onClick={()=>{choisir(n.id);void agir(()=>choisirPage(n.cible?.page??(projet.etat.pages.some(p=>p.id===n.ancre.page)?n.ancre.page:projet.etat.active)))}}>Rattacher la remarque</button>
        {n.cible&&<button onClick={()=>void agir(async()=>{const courant=(await appeler('lire_commentaires_partages',{})).find((v:Retour)=>v.id===n.id);if(!courant?.cible)throw Error('La cible a changé. Rattachez le commentaire.');await transmettre(courant.cible,courant.texte)})}>Préparer une retouche dans le chat</button>}
        {rattachement===n.id&&<div>
          <label>Écran<select value={page} onChange={e=>void agir(()=>choisirPage(e.target.value))}>{projet.etat.pages.map(p=><option key={p.id} value={p.id}>{p.nom}</option>)}</select></label>
          <label>Composant<select value={element} onChange={e=>viser(e.target.value)}><option value="">Sélectionner</option>{elements.map(e=><option key={e.id} value={e.id}>{e.nom} · {e.id}</option>)}</select></label>
          <button disabled={!element||!version} onClick={()=>void agir(async()=>{recevoir(await appeler('rattacher_commentaire_partage',{id:n.id,page,composant:element,version}));choisir(undefined)})}>Confirmer le rattachement</button>
          <button onClick={()=>choisir(undefined)}>Annuler</button>
        </div>}
      </article>)}
    </fieldset>
    {erreur&&<p role="alert">{erreur}</p>}
  </details>
}
