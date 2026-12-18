import {useEffect,useRef,useState} from 'react'
import {adresse} from '../adresse'
import {tr} from './langue'

export function Exporter({espace,revision,vide}:{espace:string,revision:number,vide:boolean}){
  const [destination,configurer]=useState('')
  const [lien,recevoir]=useState<{url:string,espace:string}>()
  const [copie,confirmer]=useState('')
  const [erreur,signaler]=useState('')
  const [enCours,patienter]=useState(false)
  const champ=useRef<HTMLInputElement>(null)
  const url=lien?.espace===espace?lien.url:undefined
  useEffect(()=>{
    const controle=new AbortController()
    fetch(adresse('/exporter'),{signal:controle.signal})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(r=>configurer(r.destination??''))
      .catch(()=>{})
    return ()=>controle.abort()
  },[])
  async function exporter(){
    patienter(true)
    signaler('')
    confirmer('')
    try{
      const rep=await fetch(adresse('/exporter'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({espace,revision})})
      const r=await rep.json()
      if(!rep.ok)throw Error(r.erreur??tr('Publication impossible.','Publishing failed.'))
      recevoir({url:r.url,espace})
    }catch(e){signaler(e instanceof Error?e.message:tr('Publication impossible.','Publishing failed.'))}
    finally{patienter(false)}
  }
  async function autonome(){
    patienter(true);signaler('')
    try{
      const rep=await fetch(adresse('/exporter-autonome'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({espace,revision})})
      if(!rep.ok)throw Error((await rep.json()).erreur??'Export autonome impossible.')
      const url=URL.createObjectURL(await rep.blob())
      const a=document.createElement('a');a.href=url;a.download='maquette-shape.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
    }catch(e){signaler(e instanceof Error?e.message:'Export autonome impossible.')}
    finally{patienter(false)}
  }
  async function copier(){
    if(!url)return
    try{
      await navigator.clipboard.writeText(url)
      confirmer(tr('Adresse copiée.','Link copied.'))
    }catch{
      champ.current?.focus()
      champ.current?.select()
      confirmer(tr('Adresse sélectionnée. Copiez-la depuis le navigateur.','Link selected. Copy it from the browser.'))
    }
  }
  return <div className="export-maquette">
    <button type="button" disabled={enCours||vide} onClick={()=>void exporter()}>
      {enCours?tr('Publication en cours…','Publishing…'):tr('Exporter la maquette interactive','Export the interactive mockup')}
    </button>
    <button type="button" disabled={enCours||vide} onClick={()=>void autonome()}>{tr('Télécharger la maquette autonome (HTML)','Download standalone mockup (HTML)')}</button>
    {destination&&<small>{tr('Destination de publication','Publishing destination')} · {destination}</small>}
    {erreur&&<p role="alert">{erreur}</p>}
    {url&&<>
      <label>{tr('Adresse de la version publiée','Published version link')}
        <input ref={champ} value={url} readOnly/>
      </label>
      <div className="actions">
        <a href={url} target="_blank" rel="noopener noreferrer">{tr('Ouvrir le lien','Open link')}</a>
        <button type="button" onClick={()=>void copier()}>{tr('Copier le lien','Copy link')}</button>
      </div>
      {copie&&<p role="status">{copie}</p>}
    </>}
  </div>
}
