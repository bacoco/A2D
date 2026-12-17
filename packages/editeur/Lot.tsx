import {useEffect,useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import './lot.css'

type Cible={
  surfaceId:string,id:string,page:string,type:string,textes:Record<string,string>,partages?:string[],destination?:string,
  variable?:{nom:string,source:string,valeur:string},style?:{fond:string,rayon:string}
}
type Recherche={recherche:string,cibles:Cible[]}
type Proposition={proposition:string,ecarts:(Cible&{champ:string,avant:string,apres:string,clair?:string,sombre?:string})[],exclusions:Cible[],personnalise:boolean}
const cle=(c:Cible)=>c.surfaceId+'/'+c.id
const libelles:Record<string,string>={libelle:'Libellé',texte:'Corps de texte',titre:'Intitulé',sousTitre:'Sous-titre',description:'Description',aide:'Aide',
  alternative:'Alternative textuelle',legende:'Légende',auteur:'Auteur',badge:'Mention',texteRecherche:'Libellé de recherche',primary:'Fond principal',radius:'Arrondi'}
function Detail({c}:{c:Cible}){
  return <span><strong>{c.page} · {c.type}</strong> {Object.values(c.textes)[0]}<small>{cle(c)}{c.destination&&' → '+c.destination}</small>
    {c.style&&<small>Fond visible {c.style.fond} · arrondi {c.style.rayon}</small>}
    {c.variable&&<small>Règle --{c.variable.nom} = {c.variable.valeur} · {c.variable.source==='*'?'projet':c.variable.source}</small>}
    {c.partages&&<small>Contenu partagé avec {c.partages.filter(k=>k!==cle(c)).join(', ')||'cette page'}</small>}
  </span>
}

export function Lot({surfaceId,cible,aspect}:{surfaceId:string,cible?:string,aspect:string}){
  const [types,lister]=useState<string[]>([])
  const [filtre,filtrer]=useState<Record<string,string>>({})
  const [r,trouver]=useState<Recherche>()
  const [exclus,exclure]=useState<string[]>([])
  const [champ,choisir]=useState('primary')
  const [valeur,saisir]=useState('')
  const [p,proposer]=useState<Proposition>()
  const [annulation,garder]=useState<string>()
  const [statut,dire]=useState('')
  const [erreur,signaler]=useState('')
  const [occupe,attendre]=useState(false)
  const retour=useRef<HTMLElement|null>(null)
  const resultat=useRef<HTMLParagraphElement>(null)
  const alerte=useRef<HTMLParagraphElement>(null)
  useEffect(()=>{
    let actif=true
    appeler('lister_composants',{}).then(l=>{if(actif)lister(l.map((c:{nom:string})=>c.nom))}).catch(()=>{})
    appeler('lire_lot',{}).then(a=>{if(actif)garder(a.proposition)}).catch(()=>{})
    return ()=>{actif=false}
  },[])
  useEffect(()=>{
    if(occupe||!retour.current)return
    if(erreur)alerte.current?.focus()
    else resultat.current?.focus()
    retour.current=null
  },[occupe,erreur])
  function changer(nom:string,v:string){
    filtrer({...filtre,[nom]:v})
    trouver(undefined);proposer(undefined);signaler('');dire('')
  }
  async function agir(message:string,faire:()=>Promise<void>){
    retour.current=document.activeElement as HTMLElement
    attendre(true);signaler('');dire(message)
    try{await faire()}catch(e){signaler((e as Error).message);dire('')}
    finally{attendre(false)}
  }
  function rechercher(){
    return agir('Recherche en cours…',async()=>{
      const {portee,propriete,critere,rayon,...autres}=filtre
      const filtreActif=Object.fromEntries(Object.entries(autres).map(([k,v])=>[k,v.trim()]).filter(([,v])=>v))
      const q=await appeler('rechercher_elements',{filtre:{...filtreActif,aspect,
        surfaceId:portee?surfaceId:undefined,id:portee==='branche'?cible:undefined,
        rayon:rayon?Number(rayon):undefined,style:propriete?{propriete:propriete.trim(),valeur:critere??''}:undefined}})
      trouver(q);exclure([]);proposer(undefined);choisir('primary');saisir('')
      dire(q.cibles.length?q.cibles.length+' résultat(s). Décochez les éléments à exclure.':'Aucun résultat. Essayez moins de filtres.')
    })
  }
  function preparer(){
    return agir('Vérification du lot…',async()=>{
      const modification=champ==='primary'?{couleur:valeur}:champ==='radius'?{rayon:Number(valeur)}:{champ,valeur}
      const q=await appeler('proposer_lot',{recherche:r?.recherche,modification,
        exclure:r?.cibles.filter(c=>exclus.includes(cle(c))).map(({surfaceId,id})=>({surfaceId,id}))})
      proposer(q)
      dire('Avant accord · '+q.ecarts.length+' élément(s) retenu(s) · '+q.exclusions.length+' exclu(s)')
    })
  }
  function appliquer(){
    return agir('Application en cours…',async()=>{
      const q=await appeler('appliquer_lot',{proposition:p?.proposition})
      garder(q.proposition);dire('Lot appliqué à '+q.appliques+' élément(s).');trouver(undefined);proposer(undefined)
    })
  }
  function rejeter(){
    return agir('Rejet en cours…',async()=>{
      await appeler('rejeter_lot',{proposition:p?.proposition})
      proposer(undefined);dire('Proposition écartée. Aucun changement.')
    })
  }
  function annuler(){
    return agir('Annulation du lot…',async()=>{
      const q=await appeler('annuler_lot',{proposition:annulation})
      garder(undefined);dire('Lot annulé pour '+q.annules+' élément(s).');trouver(undefined);proposer(undefined)
    })
  }
  function entree(nom:string,label:string,exemple?:string){
    return <label>{label}<input type={nom==='rayon'?'number':'text'} placeholder={exemple} value={filtre[nom]??''}
      onChange={e=>changer(nom,e.target.value)}/></label>
  }
  const selection=r?.cibles.filter(c=>!exclus.includes(cle(c)))??[]
  const champs=[...new Set(r?.cibles.flatMap(c=>Object.keys(c.textes)))]
  return <fieldset className="lot" disabled={occupe}>
    <legend>Modifier par lot</legend>
    {!p&&<>
      <label>Périmètre<select value={filtre.portee??''} onChange={e=>changer('portee',e.target.value)}>
        <option value="">Tous les écrans</option><option value="page">Cet écran · {surfaceId}</option>
        {cible&&<option value="branche">Sélection et descendants · {cible}</option>}
      </select></label>
      <label>Type de composant<select value={filtre.type??''} onChange={e=>changer('type',e.target.value)}>
        <option value="">Tous les types</option>{types.map(t=><option key={t}>{t}</option>)}
      </select></label>
      {entree('texte','Contient le texte')}
      {entree('couleur','Fond visible · '+(aspect==='dark'?'sombre':'clair'),'#000091 ou rgb(0, 0, 145)')}
      <details><summary>Style et variable de thème</summary>
        {entree('variable','Variable déclarée','primary')}
        {entree('rayon','Arrondi visible en pixels')}
        {entree('propriete','Propriété du composant','fond')}
        {entree('critere','Valeur exacte','bleu')}
      </details>
      <button className="primaire" onClick={rechercher}>Rechercher les éléments</button>
    </>}
    {statut&&<p ref={resultat} tabIndex={-1} role="status">{statut}</p>}
    {erreur&&<p ref={alerte} tabIndex={-1} role="alert">{erreur}</p>}
    {p?<section>
      {p.ecarts[0].clair&&<p>Exception locale appliquée en clair et en sombre. Les règles partagées sont conservées.</p>}
      {p.personnalise&&<p>Le projet passera en mode personnalisé.</p>}
      {p.ecarts.map(c=><div key={cle(c)}><Detail c={c}/><p>{libelles[c.champ]} · <del>{c.clair?'Clair '+c.clair+' · sombre '+c.sombre:c.avant}</del> → <strong>{c.apres}</strong></p></div>)}
      {p.exclusions.length>0&&<><h3>Exclusions</h3>{p.exclusions.map(c=><Detail key={cle(c)} c={c}/>)}</>}
      <button className="primaire" onClick={appliquer}>Appliquer tout le lot</button>
      <button onClick={rejeter}>Écarter la proposition</button>
    </section>:r&&r.cibles.length>0&&<>
      {r.cibles.map(c=><label key={cle(c)} className="cible-lot">
        <input type="checkbox" checked={!exclus.includes(cle(c))} onChange={e=>exclure(e.target.checked?exclus.filter(k=>k!==cle(c)):[...exclus,cle(c)])}/>
        <Detail c={c}/>
      </label>)}
      <label>Remplacer pour {selection.length} élément(s)<select value={champ} onChange={e=>{choisir(e.target.value);saisir('')}}>
        {['primary','radius',...champs].map(k=><option key={k} value={k}>{libelles[k]}</option>)}
      </select></label>
      <label>Nouvelle valeur<input type={champ==='radius'?'number':'text'} placeholder={champ==='primary'?'#157347':champ==='radius'?'0 à 48 pixels':''} value={valeur} onChange={e=>saisir(e.target.value)}/></label>
      {['primary','radius'].includes(champ)&&<small>Exceptions locales en clair et en sombre. Les règles partagées sont conservées.</small>}
      <button className="primaire" disabled={!selection.length||!valeur.trim()} onClick={preparer}>Vérifier le lot</button>
    </>}
    {annulation&&!p&&<button onClick={annuler}>Annuler le dernier lot</button>}
  </fieldset>
}
