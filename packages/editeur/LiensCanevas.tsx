import {useEffect,useMemo,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import type {Ecran,Vue} from './Canevas'
import {useCanal} from './canal'
import {relier} from './lien'
import type {Interaction,Plan} from './projet'
import {intitule,tr} from './langue'

export type Prise={source:string,element:string,nom:string,destination?:string}
type Graphe={plan:Plan,points:Prise[]}
export type Choix={point:Prise,plan:Plan}
export const meme=(a:Pick<Prise,'source'|'element'>,b?:Prise)=>a.source===b?.source&&a.element===b.element
const palette=['#4b46c7','#087c78','#b24471','#b45c0b','#2863b2','#7039af']
export function teinte(l:Pick<Prise,'source'|'element'>){
  let n=0
  for(const c of l.source+'/'+l.element)n=(31*n+c.charCodeAt(0))>>>0
  return palette[n%palette.length]
}

export function useLiensCanevas(vue:Vue|undefined,bloque:boolean,initial?:boolean){
  const [mode,afficher]=useState(()=>initial??new URLSearchParams(location.search).has('carte'))
  useCanal(m=>{if(m.type==='vignettes'&&m.liens!==undefined)afficher(m.liens)})
  const [graphe,charger]=useState<Graphe>()
  const [attenteCible,cibler]=useState(false)
  const [choix,choisir]=useState<Choix>()
  const [occupe,attendre]=useState(false)
  const [avis,informer]=useState('')
  const [erreur,signaler]=useState('')
  const [essai,relire]=useState(0)
  const generation=useRef(0)
  const pages=vue?.pages??[]
  const empreinte=JSON.stringify(vue?.liens)
  const versions=pages.map(p=>p.id+':'+p.version).join(',')
  const nom=(id:string)=>pages.find(p=>p.id===id)?.nom??id
  function annuler(){choisir(undefined);informer('');signaler('')}
  useEffect(()=>{
    generation.current++
    charger(undefined);annuler();attendre(false)
  },[mode,vue?.session,vue?.demarrage])
  useEffect(()=>{
    if(!mode||!vue)return
    let vivant=true
    Promise.all([appeler('lire_projet',{}),appeler('lire_parcours',{})]).then(([plan,points])=>{
      if(vivant)charger(g=>g&&g.plan.revision>plan.revision?g:{plan,points})
    }).catch(()=>{if(vivant)signaler('Impossible de lire les liens. Réessayez.')})
    return ()=>{vivant=false}
  },[mode,vue?.session,vue?.demarrage,empreinte,versions,essai])

  useEffect(()=>{
    if(choix&&graphe&&choix.plan.revision!==graphe.plan.revision&&!occupe){
      annuler()
      signaler('Le projet a changé. Sélectionnez à nouveau le lien.')
    }
  },[graphe,choix,occupe])

  // Le plan contient aussi les objets rendus cliquables sans action par défaut.
  const traces=useMemo(()=>{
    const liste:Interaction[]=[...graphe?.plan.liens??[]]
    for(const point of graphe?.points??[]){
      if(point.destination&&!liste.some(l=>meme(l,point)))liste.push({...point,destination:point.destination})
    }
    return liste
  },[graphe])
  const lie=(p:Prise)=>traces.find(l=>meme(l,p))?.destination
  const destination=choix&&lie(choix.point)
  const retirable=choix&&choix.plan.liens.some(l=>meme(l,choix.point))
  const verrou=occupe||bloque||!graphe
  const preparer=(point:Prise):Choix=>({point,plan:graphe!.plan})
  function selectionner(c:Choix,attente=false){
    if(verrou)return
    cibler(attente);informer('');signaler('');choisir(c)
  }
  async function enregistrer(c:Choix,vers?:string){
    const {plan,point}=c
    if(verrou||vers===point.source||!pages.some(p=>p.id===point.source))return
    const token=generation.current
    if(vers&&vers===lie(point)&&plan.revision===graphe.plan.revision){
      selectionner(c);informer('Cet objet est déjà relié à « '+nom(vers)+' ».');return
    }
    cibler(false);attendre(true);informer('');signaler('')
    try{
      const suivant:Plan=await appeler('valider_plan',relier(plan,point.source,point.element,vers??''))
      if(token!==generation.current)return
      charger(g=>g&&g.plan.revision>suivant.revision?g:{plan:suivant,points:(g?.points??[]).map(p=>meme(p,point)?{...p,destination:vers}:p)})
      choisir(vers?{point,plan:suivant}:undefined)
      informer(vers?intitule('lien enregistré','link saved'):'Le lien a été supprimé.')
      if(!vers)relire(n=>n+1)
    }catch(e){
      if(token===generation.current){
        choisir(undefined)
        signaler(e instanceof Error?e.message:'Impossible de modifier ce lien.')
        relire(n=>n+1)
      }
    }finally{if(token===generation.current)attendre(false)}
  }
  useEffect(()=>{
    if(!mode)return
    function touche(e:KeyboardEvent){
      if(e.defaultPrevented||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return
      if(e.key==='Escape'){
        if(document.querySelector('.fleche-glissee'))return
        e.stopPropagation()
        if(occupe)return
        if(choix||avis||erreur)annuler()
        else afficher(false)
      }
      if(choix&&retirable&&['Delete','Backspace'].includes(e.key)&&!e.repeat){
        e.preventDefault();void enregistrer(choix)
      }
    }
    document.addEventListener('keydown',touche)
    return ()=>document.removeEventListener('keydown',touche)
  })
  const commande=<button aria-pressed={mode} disabled={occupe} onClick={()=>afficher(!mode)}>{tr('Liens','Links')}</button>
  const panneau=mode?<div className="liaison-canevas">
    {erreur?<><span role="alert">{erreur}</span><button onClick={()=>{annuler();relire(n=>n+1)}}>Réessayer</button></>:
      !graphe?<span role="status">Lecture des liens…</span>:choix?<>
        <strong>{nom(choix.point.source)} · {choix.point.nom}</strong>
        <span>{destination?'→ '+nom(destination):'Choisissez une page d’arrivée.'}</span>
        <small role="status">{occupe?'Enregistrement…':avis}</small>
        {retirable&&<button className="supprimer-lien" disabled={verrou} onClick={()=>void enregistrer(choix)}>Supprimer le lien</button>}
      </>:<span role="status">{avis||'Tirez le rond d’un bouton vers une page. Survolez un texte ou une image pour afficher son rond.'}</span>}
    {(choix||avis||erreur)&&<button aria-label="Annuler le lien" disabled={occupe} onClick={annuler}>✕</button>}
    <button disabled={occupe} onClick={()=>afficher(false)}>Terminer</button>
  </div>:null
  function cible(p:Ecran){
    if(!mode)return null
    if(!choix||!attenteCible||p.id===choix.point.source)return <div className="fond-objets"/>
    return <button className="cible-liaison" disabled={verrou} aria-label={'Relier à '+p.nom}
      onClick={()=>void enregistrer(choix,p.id)}><span>Relier à {p.nom}</span></button>
  }
  return {commande,panneau,mode,cible,graphe,choix,traces,verrou,selectionner,enregistrer,preparer,nom,lie}
}
export type Connexions=ReturnType<typeof useLiensCanevas>
