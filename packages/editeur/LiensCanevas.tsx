import {useEffect,useRef,useState,type DragEvent} from 'react'
import {appeler} from '../rendu/direct'
import type {Ecran,Vue} from './Canevas'
import {intitule,tr} from './langue'
import {relier} from './Parcours'
import type {Plan} from './projet'

type Point={source:string,element:string,nom:string,destination?:string}
type Depart={page:Ecran,plan:Plan,points:Point[],element:string}

export function useLiensCanevas(vue:Vue|undefined,bloque:boolean){
  const [depart,partir]=useState<Depart>()
  const [occupe,attendre]=useState(false)
  const [avis,informer]=useState('')
  const [erreur,signaler]=useState('')
  const [visibles,afficher]=useState(()=>new URLSearchParams(location.search).has('carte'))
  const [graphe,charger]=useState<{plan:Plan,points:Point[]}>()
  const glisse=useRef<Depart|undefined>(undefined)
  const pages=vue?.pages??[]
  const actif=depart?.points.find(p=>p.element===depart.element)
  const destination=pages.find(p=>p.id===actif?.destination)?.nom??actif?.destination
  useEffect(()=>{partir(undefined);informer('');signaler('')},[vue?.demarrage,vue?.session])
  function annuler(){partir(undefined);informer('');signaler('')}
  async function parcours(){
    const [plan,points]=await Promise.all([appeler('lire_projet',{}),appeler('lire_parcours',{})])
    return {plan,points:points as Point[]}
  }
  const versions=pages.map(p=>p.id+':'+p.version).join(',')
  useEffect(()=>{
    let actif=true
    if(glisse.current){
      glisse.current=undefined
      signaler('Le projet a changé pendant le glisser-déposer. Vérifiez la destination et réessayez.')
    }
    charger(undefined)
    if(visibles&&vue)parcours().then(g=>{if(actif)charger(g)}).catch(()=>{
      if(actif)signaler('Impossible de lire les liens du projet.')
    })
    return ()=>{actif=false}
  },[visibles,vue?.demarrage,vue?.revision,vue?.session,versions])
  async function commencer(page:Ecran){
    if(occupe||bloque)return
    annuler();attendre(true)
    try{
      const {plan,points:liste}=await parcours()
      const points=liste.filter(p=>p.source===page.id)
      if(!points.length){signaler('Ajoutez un bouton ou un lien à « '+page.nom+' » avant de la relier.');return}
      partir({page,plan,points,element:points[0].element})
    }catch{signaler('Impossible de lire les boutons de cette page. Réessayez.')}
    finally{attendre(false)}
  }
  async function enregistrer(cible?:Ecran,origine=depart){
    const point=origine?.points.find(p=>p.element===origine.element)
    if(!origine||!point||occupe||bloque||cible?.id===origine.page.id)return
    attendre(true);informer('');signaler('')
    try{
      // Partir des liens explicites du projet. Les liens par défaut des composants restent intacts.
      const changement=relier(origine.plan,origine.page.id,point.element,cible?.id??'')
      await appeler('valider_plan',changement)
      afficher(true)
      informer(cible?intitule('lien enregistré','link saved')+' · '+origine.page.nom+' → '+cible.nom+' via « '+point.nom+' »':intitule('lien retiré · action d’origine rétablie.','link removed · original action restored.'))
    }catch(e){signaler(e instanceof Error?e.message:'Impossible de modifier ce lien.')}
    finally{attendre(false);partir(undefined)}
  }
  const panneau=depart?<div className="liaison-canevas" onKeyDown={e=>{if(e.key==='Escape'&&!occupe){e.stopPropagation();annuler()}}}>
    <strong>{depart.page.nom}</strong>
    <label>Au clic sur <select aria-label={intitule('bouton ou lien','button or link')} value={depart.element} disabled={occupe}
      onChange={e=>partir({...depart,element:e.target.value})}>
      {depart.points.map(p=><option key={p.element} value={p.element}>{p.nom}</option>)}
    </select></label>
    <span>{destination?'Destination actuelle · '+destination+'. ':''}Cliquez sur la page d’arrivée.</span>
    {depart.plan.liens.some(l=>l.source===depart.page.id&&l.element===depart.element)&&
      <button disabled={bloque||occupe} onClick={()=>void enregistrer()}>Retirer le lien</button>}
    <button disabled={occupe} aria-label="Annuler le lien" onClick={annuler}>Annuler</button>
  </div>:avis||erreur?<div className="liaison-canevas" role={erreur?'alert':'status'}>
    <span>{erreur||avis}</span><button aria-label="Fermer le message" onClick={annuler}>✕</button>
  </div>:null
  function commande(p:Ecran){
    if(pages.length<2)return null
    if(depart)return <span>{p.id===depart.page.id?'Départ':'Arrivée possible'}</span>
    return <button disabled={occupe||bloque} onClick={()=>void commencer(p)} aria-label={'Relier depuis '+p.nom}>Relier</button>
  }
  function cible(p:Ecran){
    if(!depart)return null
    const source=depart.page.id===p.id
    return <button className="cible-liaison" disabled={source||occupe||bloque} aria-label={source?'Départ · '+p.nom:'Relier à '+p.nom}
      onClick={()=>void enregistrer(p)}><span>{source?'Départ':'Relier à '+p.nom}</span></button>
  }
  function boutons(page:Ecran){
    if(!visibles||!graphe||depart)return null
    const points=graphe.points.filter(p=>p.source===page.id)
    if(!points.length)return null
    return <div className="boutons-parcours">
      {points.map(({element,nom,destination})=>{
        const origine={page,element,points,plan:graphe.plan}
        const cible=pages.find(p=>p.id===destination)?.nom??
          (destination==='@retour'?tr('Retour','Back'):destination||tr('À relier','Unlinked'))
        return <button key={element} title={nom+' → '+cible} draggable={!bloque&&!occupe} disabled={bloque||occupe}
          onClick={()=>{annuler();partir(origine)}}
          onDragStart={e=>{
            glisse.current=origine
            e.dataTransfer.effectAllowed='link'
            e.dataTransfer.setData('text/plain',nom)
          }} onDragEnd={()=>{glisse.current=undefined}}>
          <span>{nom}</span><small data-libre={!destination}>→ {cible}</small>
        </button>
      })}
    </div>
  }
  function depot(page:Ecran){
    return {
      onDragOver:(e:DragEvent)=>{
        if(glisse.current&&glisse.current.page.id!==page.id){
          e.preventDefault();e.dataTransfer.dropEffect='link'
        }
      },
      onDrop:(e:DragEvent)=>{
        const origine=glisse.current
        if(!origine)return
        e.preventDefault();glisse.current=undefined
        void enregistrer(page,origine)
      }
    }
  }
  return {commande,cible,panneau,visibles,afficher,boutons,depot,enCours:!!depart}
}
