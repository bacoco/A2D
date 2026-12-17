import {useId,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {appeler} from '../rendu/direct'
import './inspecteur.css'

type Aspect='light'|'dark'
type Variable={nom:string,portee:string,origine:Aspect,valeur:string}
type Rendu={balise:string,texte?:string,lien?:string,largeur:number,hauteur:number,marge:string,interieur:string,
  rayon:string,police:string,taille:string,graisse:string,interligne:string,couleur:string,fond:string,variables:Record<string,string>}
type Mesure={largeur:number,aspect:Aspect,alertes:string[],rendu?:Rendu}
type Fiche={component:string,parent?:string,enfants:string[],action?:string,destination?:string,mode:string,
  variables:Record<Aspect,Variable[]>,mesures:Mesure[]}
type Rapport={id:string,surfaceId:string,version:number,revisionTheme:number,avant:Fiche,apres?:Fiche,alertes:string[]}
const ambiance=(aspect:Aspect)=>aspect==='light'?'Clair':'Sombre'

function Resultats({rapport}:{rapport:Rapport}){
  const [indice,choisir]=useState(0)
  const {avant,apres,alertes,surfaceId}=rapport
  const {aspect}=avant.mesures[indice]
  const fiches=apres?[avant,apres]:[avant]
  const noms=Array.from(new Set(fiches.flatMap(f=>f.variables[aspect].map(v=>v.nom))))
  function ligne(nom:string,lire:(fiche:Fiche,rendu?:Rendu)=>ReactNode){
    const valeurs=fiches.map(f=>lire(f,f.mesures[indice].rendu))
    const changement=apres&&valeurs[0]!==valeurs[1]&&valeurs.every(v=>typeof v!=='object')
    return <tr key={nom}><th scope="row">{nom}</th>
      {valeurs.map((v,i)=><td key={i}>{changement&&i===1?<strong>{v||'—'}</strong>:v||'—'}</td>)}</tr>
  }
  function variable(nom:string,fiche:Fiche,rendu?:Rendu){
    const v=fiche.variables[aspect].find(v=>v.nom===nom)
    if(!v)return
    const source=v.portee==='*'?'Projet':v.portee===surfaceId?'Écran':v.portee===surfaceId+'/'+rapport.id?'Élément':'Parent · '+v.portee.split('/')[1]
    return <><small>{source} · {ambiance(v.origine)}</small>{v.valeur}
      <small>CSS calculée · {rendu?.variables[nom]||'non définie'}</small></>
  }
  return <>
    <p>{surfaceId} · v{rapport.version} · thème v{rapport.revisionTheme}</p>
    {apres&&<p>La proposition comprend tous les changements encore en attente dans ce lot.</p>}
    {alertes.length>0&&<p role="alert">{alertes.join(' ')}</p>}
    <div role="group" aria-label="Rendu de la maquette">
      {avant.mesures.map(({largeur,aspect},i)=>{
        const alerte=fiches.some(f=>f.mesures[i].alertes.length)
        return <button type="button" key={i} aria-pressed={i===indice} onClick={()=>choisir(i)}>
          {largeur} px · {ambiance(aspect)}{alerte&&<span aria-label="Attention"> ⚠</span>}
        </button>
      })}
    </div>
    {fiches.map((f,i)=>f.mesures[indice].alertes.length>0&&<p key={i} role="alert">
      {apres&&(i?'Proposition · ':'Actuel · ')}{f.mesures[indice].alertes.join(' ')}
    </p>)}
    <table aria-label="Propriétés et valeurs mesurées">
      <thead><tr><th scope="col">Propriété</th><th scope="col">Actuel</th>{apres&&<th scope="col">Proposition</th>}</tr></thead>
      <tbody>
        {ligne('Composant',f=>f.component)}
        {ligne('Parent',f=>f.parent)}
        {ligne('Enfants',f=>f.enfants.join(', '))}
        {ligne('Action',f=>f.action)}
        {ligne('Destination',f=>f.destination)}
        {ligne('Balise',(_,r)=>r?.balise)}
        {ligne('Adresse du lien',(_,r)=>r?.lien)}
        {ligne('Libellé',(_,r)=>r?.texte)}
        {ligne('Dimensions',(_,r)=>r&&r.largeur+' × '+r.hauteur+' px')}
        {ligne('Marges',(_,r)=>r?.marge)}
        {ligne('Retrait interne',(_,r)=>r?.interieur)}
        {ligne('Arrondi',(_,r)=>r?.rayon)}
        {ligne('Police',(_,r)=>r?.police)}
        {ligne('Taille',(_,r)=>r?.taille)}
        {ligne('Graisse',(_,r)=>r?.graisse)}
        {ligne('Interligne',(_,r)=>r?.interligne)}
        {ligne('Couleur',(_,r)=>r?.couleur)}
        {ligne('Fond',(_,r)=>r?.fond)}
        {ligne('Thème',f=>f.mode==='personnalise'?'personnalisé':f.mode)}
        {noms.map(nom=>ligne('--'+nom,(f,r)=>variable(nom,f,r)))}
      </tbody>
    </table>
    <p>{noms.length?'La portée et la valeur déclarée précèdent la variable CSS calculée. Les propriétés mesurées peuvent différer.':'Aucune variable personnalisée sur cette sélection.'}</p>
  </>
}

export function Inspecteur({surfaceId,id,proposition}:{surfaceId:string,id:string,proposition?:string}){
  const modal=useRef<HTMLDialogElement>(null)
  const titre=useId()
  const [rapport,montrer]=useState<Rapport>()
  const [attente,patienter]=useState(false)
  const [erreur,signaler]=useState('')
  async function mesurer(){
    if(attente)return
    patienter(true)
    signaler('')
    montrer(undefined)
    modal.current?.showModal()
    try{montrer(await appeler('inspecter_element',{surfaceId,id,proposition}))}
    catch(e){signaler((e as Error).message)}
    finally{patienter(false)}
  }
  return <>
    <button className="inspecter-rendu" type="button" aria-haspopup="dialog" disabled={attente} onClick={()=>void mesurer()}>
      {attente?'Mesure en cours…':proposition?'Comparer le rendu':'Inspecter le rendu'}
    </button>
    {createPortal(<dialog className="mesures-rendu" ref={modal} aria-labelledby={titre}
      onCancel={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
      <header><h2 id={titre}>Rendu de {id}</h2>
        <button type="button" onClick={()=>modal.current?.close()}>Fermer</button></header>
      {attente&&<p role="status">Mesure de la maquette à 390 et 1440 px, en clair et sombre…</p>}
      {erreur&&<p role="alert">{erreur}</p>}
      {rapport&&<Resultats rapport={rapport}/>}
      {!attente&&<button type="button" onClick={()=>void mesurer()}>{erreur?'Réessayer':'Actualiser les mesures'}</button>}
    </dialog>,document.body)}
  </>
}
