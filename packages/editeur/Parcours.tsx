import {useEffect,useState} from 'react'
import {appeler} from '../rendu/direct'
import type {Projet,Plan} from './projet'

type Point={source:string,element:string,nom:string,destination?:string}
function usePoints(projet:Projet,cle=''){
  const [points,charger]=useState<Point[]>([])
  const {revision,active}=projet.etat
  useEffect(()=>{
    let vivant=true
    appeler('lire_parcours',{}).then(p=>{if(vivant)charger(p)}).catch(e=>{if(vivant)projet.dire(String(e))})
    return ()=>{vivant=false}
  },[active,revision,cle,projet.dire])
  return points
}
export function relier({revision,liens}:Plan,source:string,element:string,destination:string){
  const autres=liens.filter(l=>l.source!==source||l.element!==element)
  return {revision,pages:[],liens:destination?[...autres,{source,element,destination}]:autres}
}
export function Destination({projet,cible,ouvrir,generer,occupe}:{projet:Projet,cible:string,ouvrir:(plan:Plan)=>void,generer:(s:string)=>void,occupe:boolean}){
  const {active,pages,liens}=projet.etat
  const p=usePoints(projet,cible).find(x=>x.source===active&&x.element===cible)
  const [url,saisir]=useState('')
  const [externe,afficher]=useState(false)
  const [attente,patienter]=useState(false)
  if(!p)return null
  const dest=liens.find(l=>l.source===active&&l.element===cible)?.destination??''
  const plan=(id:string)=>relier(projet.etat,active,cible,id)
  async function choisir(id:string){
    afficher(id==='@url')
    if(id==='@url'){saisir(dest.startsWith('http')?dest:'');return}
    if(id==='@ia'){generer('Crée une page de destination adaptée au bouton ou lien « '+p!.nom+' » de la page actuelle ('+active+'), élément '+cible+'. Relie cet élément à la nouvelle page.');return}
    if(id==='@vide'){
      const id='page_'+crypto.randomUUID().replaceAll('-','')
      ouvrir({...plan(id),pages:[{id,nom:'Écran '+(pages.length+1)}]})
      return
    }
    patienter(true)
    try{await appeler('valider_plan',plan(id));await projet.piloter();projet.dire('')}
    catch(e){projet.dire(String(e))}finally{patienter(false)}
  }
  return <fieldset className="destination" disabled={occupe||attente}>
    <legend>Au clic sur « {p.nom} »</legend>
    <select aria-label="Destination" value={externe||dest.startsWith('http')?'@url':dest} onChange={e=>void choisir(e.target.value)}>
      <option value="">Action d’origine</option>
      {pages.filter(x=>x.id!==active).map(x=><option key={x.id} value={x.id}>{x.nom}</option>)}
      <option value="@vide">＋ Créer une page blanche</option>
      <option value="@ia">✦ Générer la destination</option>
      <option value="@url">↗ Ouvrir une URL</option>
      <option value="@retour">← Revenir en arrière</option>
    </select>
    {(externe||dest.startsWith('http'))&&<form onSubmit={e=>{e.preventDefault();void choisir(url)}}>
      <input type="url" aria-label="URL" placeholder="https://" required pattern="https?://.+" value={externe?url:dest} onChange={e=>{afficher(true);saisir(e.target.value)}}/>
      <button>Relier</button></form>}
  </fieldset>
}
