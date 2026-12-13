import {useEffect,useState} from 'react'
import {appeler} from '../rendu/direct'
import {useProjet,type Projet,type Plan} from './projet'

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

export function CarteParcours(){
  const english=new URLSearchParams(location.search).get('lang')==='en'
  const projet=useProjet()
  const {pages,liens,active,revision,positions}=projet.etat
  const points=usePoints(projet)
  const [depart,partir]=useState<Point>()
  const [attente,patienter]=useState(false)
  const [drag,glisser]=useState<{id:string,x:number,y:number}>()
  const [local,placer]=useState<Record<string,{x:number,y:number}>>({})
  const liste=(id:string)=>points.filter(p=>p.source===id)
  const hauteur=Math.max(160,...pages.map(p=>100+liste(p.id).length*48))
  const coords=pages.map(({id},i)=>local[id]??positions?.[id]??{x:48+i%3*340,y:40+Math.floor(i/3)*hauteur})
  async function sauver(args:Plan){
    patienter(true)
    try{await appeler('valider_plan',args);await projet.piloter();partir(undefined);projet.dire('')}
    catch(e){projet.dire(String(e))}finally{patienter(false)}
  }
  return <div className="pupitre carte">
    <div className="marque"><strong>{english?'User flow':'Parcours'}</strong><span>{pages.length} page{pages.length>1?'s':''} · {liens.length} interaction{liens.length>1?'s':''}</span></div>
    <div className="legende">{projet.erreur||(english?(depart?'Select a destination for '+depart.nom:'Drag a page by its title. To connect two pages, drag a button to its destination or click both in turn.'):depart?'« '+depart.nom+' » → cliquez sur la page de destination':'Déplacez les pages par leur titre. Reliez un bouton à une page par glisser-déposer ou en deux clics.')}
      {depart&&<button onClick={()=>partir(undefined)}>{english?'Cancel':'Annuler'}</button>}</div>
    <div className="planche-parcours"><div style={{position:'relative',width:Math.max(1,...coords.map(c=>c.x+320)),height:Math.max(1,...coords.map(c=>c.y+hauteur))}}>
      <svg width="100%" height="100%" aria-hidden="true" style={{position:'absolute',pointerEvents:'none'}}>
        <defs><marker id="fleche" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="currentColor"/></marker></defs>
        {liens.map((l,i)=>{
          const a=coords[pages.findIndex(p=>p.id===l.source)],b=coords[pages.findIndex(p=>p.id===l.destination)]
          if(!a||!b)return null
          const rang=liste(l.source).findIndex(p=>p.element===l.element)
          const x=a.x+248,y=a.y+(rang<0?24:72+48*rang)
          const chemin=b.x>x?'M'+x+' '+y+' C'+(x+48)+' '+y+' '+(b.x-48)+' '+(b.y+24)+' '+b.x+' '+(b.y+24):
            'M'+x+' '+y+' h24 V'+(b.y-16)+' H'+(b.x+124)+' V'+b.y
          return <path key={i} d={chemin} fill="none" stroke="currentColor" strokeWidth="2" markerEnd="url(#fleche)"/>
        })}
      </svg>
      {pages.map(({id,nom},i)=>{
        function ouvrir(){
          if(!depart)return void projet.piloter({active:id,mode:'Utiliser'})
          if(depart.source!==id&&!attente)void sauver(relier(projet.etat,depart.source,depart.element,id))
        }
        return <article key={id} aria-current={active===id?'page':undefined} style={{left:coords[i].x,top:coords[i].y}}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();ouvrir()}}>
          <button className="noeud" onPointerDown={e=>{
            if(depart||e.button!==0)return
            e.currentTarget.setPointerCapture(e.pointerId)
            glisser({id,x:e.clientX-coords[i].x,y:e.clientY-coords[i].y})
          }} onPointerMove={e=>{
            if(drag?.id===id)placer({...local,[id]:{x:Math.max(24,e.clientX-drag.x),y:Math.max(24,e.clientY-drag.y)}})
          }} onPointerUp={()=>{
            glisser(undefined)
            if(local[id])void appeler('placer_page',{revision,surfaceId:id,...local[id]}).then(()=>projet.piloter()).catch(e=>projet.dire(String(e))).finally(()=>placer({}))
          }} onPointerCancel={()=>{glisser(undefined);placer({})}} onClick={ouvrir}>{nom}</button>
          {liste(id).map(p=><button key={p.element} draggable onDragStart={()=>partir(p)} aria-pressed={depart===p} onClick={()=>partir(p)}>
            {p.nom} <small>{pages.find(x=>x.id===p.destination)?.nom??(p.destination==='@retour'?(english?'Back':'Retour'):p.destination||(english?'Unlinked':'À relier'))}</small> ↗</button>)}
        </article>
      })}
    </div></div>
  </div>
}
