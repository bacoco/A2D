import {useState} from 'react'
import {appeler} from '../rendu/direct'
import {ouvrir} from './Fenetres'

export function Variantes({surfaceId,surfaces,version,cible}:{surfaceId:string,surfaces:string[],version:number,cible?:string}){
  const [nom,nommer]=useState('')
  const [autre,comparer]=useState('')
  const [parent,placer]=useState('root')
  const [message,dire]=useState('')
  async function dupliquer(){
    try{
      await appeler('dupliquer_surface',{surfaceId,destination:nom})
      comparer(nom);nommer('');dire('Variante créée.')
    }catch(e){dire(String(e))}
  }
  async function copier(){
    try{
      const versions=await appeler('versions',{surfaceId:autre})
      const r=await appeler('copier_branche',{source:surfaceId,id:cible,surfaceId:autre,parent,
        versionSource:version,version:versions.at(-1).numero})
      dire('Copie dans '+autre+' · '+r.touches.join(', '))
    }catch(e){dire(String(e))}
  }
  return <details className="variantes"><summary>Comparer et combiner</summary>
    <div className="outils">
      <input placeholder="Nom de la variante" value={nom} onChange={e=>nommer(e.target.value)}/>
      <button disabled={!nom} onClick={dupliquer}>Dupliquer</button>
      <select aria-label="Destination" value={autre} onChange={e=>comparer(e.target.value)}>
        <option value="">Autre écran</option>
        {surfaces.filter(s=>s!==surfaceId).map(s=><option key={s}>{s}</option>)}
      </select>
      {autre&&<><button onClick={()=>ouvrir('editeur',autre)}>Comparer ↗</button>
        {cible&&cible!=='root'&&<>
          <label>Parent de destination <input value={parent} onChange={e=>placer(e.target.value)}/></label>
          <button onClick={copier}>Copier {cible} dans {autre}</button>
          <small>La copie utilise les données de destination.</small>
        </>}</>}
      <output>{message}</output>
    </div>
  </details>
}
