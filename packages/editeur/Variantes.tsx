import {useState} from 'react'
import {appeler} from '../rendu/direct'
import {ouvrir} from './Fenetres'

export function Variantes({surfaceId,surfaces,version,cible}:{surfaceId:string,surfaces:string[],version:number,cible?:string}){
  const [nom,nommer]=useState('')
  const [autre,comparer]=useState('')
  const [parent,placer]=useState('root')
  const [message,dire]=useState('')
  const [attente,patienter]=useState(false)
  const destinations=surfaces.filter(s=>s!==surfaceId)
  let suggestion='variante'
  for(let i=2;surfaces.includes(suggestion);i++)suggestion='variante_'+i
  async function dupliquer(){
    const destination=nom.trim()||suggestion
    if(surfaces.includes(destination))return dire('Ce nom est déjà utilisé. Choisissez un autre nom.')
    if(!/^[A-Za-z_][A-Za-z0-9_]{0,80}$/.test(destination))
      return dire('Utilisez 81 caractères maximum, sans accents ni espaces. Commencez par une lettre ou un tiret bas.')
    patienter(true)
    dire('Création de la copie…')
    try{
      await appeler('dupliquer_surface',{surfaceId,destination})
      comparer(destination);nommer('');dire('Variante créée.')
    }catch{dire('Création impossible. Vérifiez le nom et la connexion à la maquette.')}
    finally{patienter(false)}
  }
  async function copier(){
    patienter(true)
    dire('Copie en cours…')
    try{
      const versions=await appeler('versions',{surfaceId:autre})
      const r=await appeler('copier_branche',{source:surfaceId,id:cible,surfaceId:autre,parent,
        versionSource:version,version:versions.at(-1).numero})
      dire('Copie dans '+autre+' · '+r.touches.join(', '))
    }catch{dire('Copie impossible. Vérifiez le conteneur et la version de destination.')}
    finally{patienter(false)}
  }
  return <details className="variantes"><summary>{new URLSearchParams(location.search).get('lang')==='en'?'Variants':'Variantes'}</summary>
    <form className="outils" onSubmit={e=>{e.preventDefault();if(!attente)void dupliquer()}}>
      <input aria-label="Nom de la copie" placeholder={'Nom facultatif · '+suggestion} value={nom} disabled={attente}
        onChange={e=>{nommer(e.target.value);dire('')}}/>
      <button className="creer" disabled={attente}>Créer une copie</button>
      {!destinations.length&&<small>La copie pourra être modifiée sans changer cet écran.</small>}
    </form>
    {destinations.length>0&&<div className="outils">
      <select aria-label="Destination" value={autre} disabled={attente} onChange={e=>{comparer(e.target.value);dire('')}}>
        <option value="">Choisir une variante</option>
        {destinations.map(s=><option key={s}>{s}</option>)}
      </select>
      {autre&&<><button onClick={()=>{if(!ouvrir('editeur',autre))dire('Autorisez les fenêtres pour comparer les variantes.')}}>Comparer ↗</button>
        {cible&&cible!=='root'&&<>
          <label>Parent de destination <input value={parent} onChange={e=>placer(e.target.value)}/></label>
          <button disabled={attente} onClick={copier}>Copier {cible} dans {autre}</button>
          <small>La copie utilise les données de destination.</small>
        </>}</>}
    </div>}
    <output role="status">{message}</output>
  </details>
}
