import {Inspecteur} from './Inspecteur'
import {Illustration} from './Illustration'
import type {Projet} from './projet'
import {Dimensions,cadre} from './Dimensions'
import {Icone} from './Icone'
import {ouvrir,duo} from './Fenetres'
import {Variantes} from './Variantes'
import {Decisions} from './Decisions'
import {useChronologie} from './chronologie'
import {usePartage} from './partage'
import {Calque,formes,esquissePng,type Note} from './Calque'
import {Fiche,Ajout,intitule,champ,type ElementUI} from './Fiche'
import {diffuser,useCanal} from './canal'
import {destinationAncre,interactionLiee,lienExterne,localiser,type Cible} from './cibles'
import {useCallback,useState,useEffect,useRef} from 'react'
import {Direct,appeler} from '../rendu/direct'
import type {Catalog} from '@a2ui/web_core'
import type {Enregistreur} from './EnregistrementParcours'

type Parametres={projet?:Projet,commandes?:boolean,catalogue:Catalog<any,any>,afficher:(s:string)=>void,action:(a:any)=>void,
  surfaceId:string,surface:(s:string)=>void,cible?:string,viser:(s?:string)=>void,demander:(s:string)=>void,
  generer?:()=>void,lien?:React.ReactNode,enregistrerParcours?:Enregistreur}
const modes=['Utiliser','Montrer','Annoter'] as const
export function Gestes({projet,commandes=false,catalogue,afficher,action,cible,viser:principal,surfaceId,surface,demander,generer,lien,enregistrerParcours}:Parametres){
  const [panneau,deplier]=useState(commandes||!duo)
  const [illustration,ouvrirIllustration]=useState<string>()
  const rendu=!!projet&&!commandes
  const pilotage=projet?.etat
  const [editionNote,noter]=useState<number>()
  const [brouillons,saisir]=useState<Record<number,string>>({})
  useEffect(()=>{noter(undefined);saisir({})},[surfaceId])
  const option=useRef(false)
  useEffect(()=>{
    const touche=(e:KeyboardEvent)=>{if(e.key==='Alt')option.current=e.type==='keydown'}
    const oublier=()=>{option.current=false}
    window.addEventListener('keydown',touche)
    window.addEventListener('keyup',touche)
    window.addEventListener('blur',oublier)
    return ()=>{
      window.removeEventListener('keydown',touche)
      window.removeEventListener('keyup',touche)
      window.removeEventListener('blur',oublier)
    }
  },[])
  const [formeLocal,outilLocal]=useState(duo?'Objet':formes[0])
  const forme=pilotage?.forme??formeLocal
  const outil=projet?(v:typeof forme)=>projet.piloter({forme:v}):outilLocal
  const [bilan,resumer]=useState<any>()
  const {etat:{selection,dessins,remarques:notes},modifier:partager,pret}=usePartage(surfaceId,bilan?.numero,principal,afficher)
  const dessiner=(dessins:Note[])=>partager({dessins})
  function ajouter(n:Note,commence?:number){
    envoyer.current('dessin',{dessin:n,commence})
    partager({dessins:[...dessins,n],selection:n.cibles})
    noter(dessins.length)
    requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('.note:last-of-type input')?.focus({preventScroll:true}))
  }
  const [multipleLocal,cumulerLocal]=useState(false)
  const multiple=pilotage?.multiple??multipleLocal
  const cumuler=projet?(v:typeof multiple)=>projet.piloter({multiple:v}):cumulerLocal
  function choisir(selection:Cible[]){envoyer.current("selection",{selection});partager({selection})}
  function viser(id?:string){choisir(id?[{id}]:[])}
  const [depose,proposer]=useState<{id:string,version:number,ecran:string}>()
  useEffect(()=>{
    if(!depose||!pret||bilan?.numero<depose.version)return
    if(surfaceId===depose.ecran&&bilan?.numero===depose.version)viser(depose.id)
    proposer(undefined)
  },[depose,pret,bilan?.numero,surfaceId])
  const [choisiLocal,changerLocal]=useState<typeof modes[number]>(duo?'Montrer':modes[0])
  const choisi=pilotage?.mode??choisiLocal
  const changer=projet?(v:typeof choisi)=>projet.piloter({mode:v}):changerLocal
  const [deplacementLocal,autoriserLocal]=useState(!duo)
  const deplacement=pilotage?.deplacement??deplacementLocal
  const autoriser=projet?(v:typeof deplacement)=>projet.piloter({deplacement:v}):autoriserLocal
  const [numerosLocal,numeroterLocal]=useState(false)
  const numeros=pilotage?.numeros??numerosLocal
  const numeroter=projet?(v:typeof numeros)=>projet.piloter({numeros:v}):numeroterLocal
  const [liste,lister]=useState<ElementUI[]>([])
  const [surfaces,recenser]=useState<string[]>([])
  const [ecarts,signaler]=useState<{id:string,version:number}[]>([])
  const [schema,decrire]=useState<any>({})
  const [glisse,glisser]=useState('')
  const [pointeur,pointer]=useState<{x:number,y:number}>()
  // Ce que la télécommande s'apprête à toucher, surligné dans l'aperçu.
  const survole=useRef<HTMLElement|undefined>(undefined)
  useCanal(m=>{
    if(m.type!=='survol'||commandes||!zone.current)return
    survole.current?.classList.remove('survole')
    const el=m.id?cadre(zone.current,m.id):undefined
    el?.classList.add('survole')
    el?.scrollIntoView({block:'nearest',behavior:'smooth'})
    survole.current=el
  })
  const [insertion,inserer]=useState('')
  const [cote,orienter]=useState('avant')
  const directions:Record<string,string>={avant:'Au-dessus',apres:'En dessous',gauche:'À gauche',droite:'À droite'}
  const traits:Record<string,string>={avant:'0 -6px 0',apres:'0 6px 0',gauche:'-6px 0 0',droite:'6px 0 0'}
  const {zone,envoyer,dictee}=useChronologie(surfaceId,bilan?.numero,commandes)
  const mode=dictee&&choisi==='Utiliser'?'Montrer':choisi
  const glissable=!dictee&&deplacement&&mode==='Montrer'
  useEffect(()=>{if(dictee){glisser('');inserer('')}},[dictee])
  const choix=liste.find(c=>c.id===cible)
  const parent=(id:string)=>liste.find(c=>c.enfants?.includes(id))
  const parents:ElementUI[]=[]
  for(let n=choix&&parent(choix.id);n;n=parent(n.id))parents.push(n)
  const actif=mode!=='Utiliser'
  const actualiser=useCallback(async()=>{
    const ids=projet?[surfaceId]:Array.from(zone.current?.querySelectorAll<HTMLElement>('[data-surface]')??[],el=>el.dataset.surface!)
    zone.current?.querySelectorAll<HTMLElement>('[data-surface]').forEach(el=>{el.hidden=el.dataset.surface!==surfaceId})
    recenser(ids)
    if(!ids.includes(surfaceId))return
    const {components}=await appeler('lire_surface',{surfaceId})
    lister(components)
    const v=(await appeler('versions',{surfaceId})).at(-1)
    resumer(v)
    signaler(anciens=>[
      ...anciens.filter(e=>!v?.touches.includes(e.id)),
      ...(v?.horsCible??[]).map((id:string)=>({id,version:v.numero}))
    ])
  },[surfaceId])
  useEffect(()=>{
    if(!commandes)return
    let actif=true,version=0
    const suivre=async()=>{
      try{
        const v=(await appeler('versions',{surfaceId})).at(-1)?.numero
        if(actif&&version!==v){await actualiser();version=v}
      }catch(e){if(actif)afficher(String(e))}
    }
    void suivre()
    const timer=setInterval(suivre,550)
    return ()=>{actif=false;clearInterval(timer)}
  },[commandes,actualiser,afficher,surfaceId])
  const maj=useCallback(()=>{setTimeout(()=>actualiser().catch(e=>afficher(e.message)),50)},[actualiser,afficher])
  useEffect(()=>{
    let actif=true
    decrire({})
    if(choix)appeler('decrire_composant',{nom:choix.component}).then(r=>{
      if(actif)decrire(r.contrat.allOf.at(-1).properties)
    }).catch(e=>afficher(e.message))
    return ()=>{actif=false}
  },[choix?.component,afficher])
  useEffect(()=>{
    for(const el of zone.current?.querySelectorAll<HTMLElement>('[data-noeud],[data-enfant]')??[]){
      const id=el.dataset.enfant??el.dataset.noeud
      const annote=mode==='Annoter'&&dessins.some(n=>n.forme==='Objet'&&n.version===bilan?.numero&&n.cibles[0]?.id===id)
      el.classList.toggle('choisi',actif&&!annote&&selection.some(c=>c.id===id))
      el.classList.toggle('depot',!!insertion&&id===insertion)
      if(id===insertion)el.style.setProperty('--trait-depot',traits[cote])
      else el.style.removeProperty('--trait-depot')
      const mobile=glissable&&id!=='root'
      if(el.dataset.enfant)el.draggable=mobile
      else for(const enfant of el.children)if(enfant instanceof HTMLElement&&!enfant.dataset.noeud){
        if(mobile)enfant.draggable=true
        else enfant.removeAttribute('draggable')
      }
    }
  },[liste,selection,mode,insertion,cote,glissable,dessins,bilan?.numero])
  async function faire(op:string,args:object){
    if(dictee)return
    try{
      const r=await appeler(op,{surfaceId,...args})
      afficher('')
      if(op==='retirer_composant')viser(undefined)
      if(args&&'version' in args&&'id' in args)signaler(es=>es.filter(e=>e.id!==args.id||e.version!==args.version))
      return r
    }catch(e){afficher(String(e))}
  }
  const modifier=(cle:string,valeur:any,id=cible)=>faire('retoucher',{id,proprietes:{[cle]:valeur}})
  function bouger(id:string,sens:number){
    if(!glissable&&!commandes)return
    const p=parent(id)
    if(!p?.enfants)return
    const position=p.enfants.indexOf(id)+sens
    if(position>=0&&position<p.enfants.length)faire('deplacer_composant',{id,parent:p.id,position})
  }
  function composer(operation:object){
    if((glissable||commandes)&&bilan)return faire('composer',{version:bilan.numero,operations:Array.isArray(operation)?operation:[operation]})
  }
  // Lâché dans le vide à côté d’un élément, à sa hauteur : le placer à sa droite ou à sa gauche.
  function aCote(e:React.DragEvent){
    if(!zone.current)return
    const dans=(id:string,ancetre:string):boolean=>id===ancetre||!!parent(id)&&dans(parent(id)!.id,ancetre)
    let proche:{id:string,sens:string}|undefined,distance=Infinity
    for(const c of liste){
      if(c.enfants||!parent(c.id)||dans(c.id,glisse))continue
      const r=cadre(zone.current,c.id)?.getBoundingClientRect()
      if(!r?.width||e.clientY<r.top||e.clientY>r.bottom)continue
      if(e.clientX>=r.left&&e.clientX<=r.right)return
      const ecart=e.clientX>r.right?e.clientX-r.right:r.left-e.clientX
      if(ecart<distance){distance=ecart;proche={id:c.id,sens:e.clientX>r.right?'droite':'gauche'}}
    }
    return proche
  }
  function position(e:React.DragEvent){
    const aside=aCote(e)
    if(aside)return aside
    const cible=e.target as HTMLElement
    const boite=cible.closest<HTMLElement>('[data-case]')
    const id=identifiant(e)??''
    // Dans le vide d’une colonne, viser le contenu de cette colonne.
    const conteneur=boite===cible?boite.dataset.case:id||'root'
    const voisins=liste.find(c=>c.id===conteneur)?.enfants
    if(voisins&&zone.current){
      let distance=Infinity,proche
      for(const voisin of voisins){
        if(voisin===glisse)continue
        const rect=cadre(zone.current,voisin)?.getBoundingClientRect()
        if(!rect?.width)continue
        if(e.clientY>rect.top&&e.clientY<rect.bottom){proche=undefined;break}
        const ecart=Math.min(Math.abs(e.clientY-rect.top),Math.abs(e.clientY-rect.bottom))
        if(ecart<distance){
          distance=ecart
          proche={id:voisin,sens:e.clientY<=rect.top?'avant':'apres'}
        }
      }
      if(proche)return proche
    }
    if(boite){
      const r=boite.getBoundingClientRect()
      if(e.clientX-r.left<14||r.right-e.clientX<14)
        return {id:boite.dataset.case!,sens:e.clientX-r.left<14?'gauche':'droite'}
    }
    if(cible.hasAttribute('data-dimensionne')&&cible.lastElementChild&&
      e.clientY>=cible.lastElementChild.getBoundingClientRect().bottom)return {id,sens:'apres'}
    const r=(cible.closest('[draggable=true]')??cible).getBoundingClientRect()
    const bord=Math.min(72,r.width/4)
    const vertical=Math.min(10,r.height/4)
    const sens=e.clientY>=r.bottom-vertical?'apres':e.clientY<=r.top+vertical?'avant':
      e.clientX-r.left<bord?'gauche':r.right-e.clientX<bord?'droite':
      e.clientY<r.top+r.height/2?'avant':'apres'
    return {id,sens}
  }
  function deposer(id:string,sens='avant'){
    pointer(undefined)
    const p=parent(id)
    if(glissable&&glisse&&glisse!==id&&p?.enfants){
      composer({operation:'placer',id:glisse,repere:id,cote:sens})?.then(r=>{
        if(r)proposer({id:glisse,version:r.numero,ecran:surfaceId})
      })
    }
    glisser('');inserer('')
  }
  // Dupliquer : la copie arrive en fin de conteneur, puis rejoint la place qui suit l’original.
  async function dupliquer(id:string){
    const p=parent(id)
    if(!p?.enfants||!bilan)return
    const n=p.enfants.length
    if(!await faire('copier_branche',{source:surfaceId,id,parent:p.id,version:bilan.numero,versionSource:bilan.numero}))return
    const copie=(await appeler('lire_surface',{surfaceId})).components.find((c:ElementUI)=>c.id===p.id)?.enfants?.[n]
    if(copie&&await faire('deplacer_composant',{id:copie,parent:p.id,position:p.enfants.indexOf(id)+1}))viser(copie)
  }
  const identifiant=(e:React.SyntheticEvent)=>localiser(e.target as Element)?.id
  function arbre(id:string):React.ReactNode{
    const c=liste.find(n=>n.id===id)
    return c&&<li key={id} className={insertion===id?'insertion':''}>
      <button draggable={glissable&&id!=='root'} aria-pressed={id===cible} data-structure={id}
        onClick={()=>viser(id)} onKeyDown={e=>{
          if(mode==='Montrer'&&e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){
            e.preventDefault();bouger(id,e.key==='ArrowUp'?-1:1)
          }
        }} onDragStart={e=>{e.dataTransfer.setData('text/plain',id);glisser(id)}}
        onDragOver={e=>{e.preventDefault();orienter('avant');inserer(id!==glisse&&parent(id)?id:'')}} onDrop={e=>{e.preventDefault();deposer(id)}}
        onDragEnd={()=>{inserer('');glisser('')}} title={c.component+' · '+id}>{intitule(c)}</button>
      {c.enfants&&<ul>{c.enfants.map(arbre)}</ul>}
    </li>
  }
  function editer(e:React.MouseEvent){
    if(mode!=='Montrer'||dictee)return
    const id=identifiant(e)
    const c=liste.find(n=>n.id===id)
    const el=e.target as HTMLElement
    if(!c||el.children.length||el.isContentEditable)return
    const champ=Object.keys(c).find(k=>!['component','id'].includes(k)&&c[k]===el.textContent)
    if(!champ)return
    const initial=el.textContent!
    el.contentEditable='plaintext-only'
    el.focus()
    window.getSelection()?.selectAllChildren(el)
    el.onkeydown=ev=>{
      if(ev.key==='Escape')el.textContent=initial
      if(['Escape','Enter'].includes(ev.key)){ev.preventDefault();el.blur()}
    }
    el.onblur=()=>{
      const texte=el.textContent
      el.contentEditable='false';el.onkeydown=null;el.onblur=null;el.textContent=initial
      if(texte!==initial)modifier(champ,texte,id)
    }
  }
  function commentaire(n:Note,i:number){
    return <form onSubmit={e=>{
            e.preventDefault()
            const champ=e.currentTarget.elements.namedItem('texte') as HTMLInputElement
            if(!champ.value.trim())return
            dessiner(dessins.map(d=>d===n?{...d,fil:[...d.fil,champ.value]}:d))
            saisir(b=>({...b,[i]:''}));noter(undefined)
          }}><input value={brouillons[i]??''} onChange={e=>saisir({...brouillons,[i]:e.target.value})} placeholder="Votre annotation…" name="texte" aria-label={'Annotation '+(i+1)}/><button aria-label="Commenter" title="Commenter"><Icone nom="Envoyer"/></button></form>
  }
  const variantes=Object.entries<any>(schema).filter(([,v])=>v.enum)
  // Modifier, c'est toucher un élément ou le glisser : le déplacement reste toujours permis dans ce mode.
  useEffect(()=>{if(commandes&&pilotage&&mode==='Montrer'&&!deplacement&&!dictee)autoriser(true)},[commandes,mode,deplacement,dictee])
  // Le croquis d'une page reste consultable après la génération, qui change de version.
  const [croquis,illustrer]=useState<{version:number,png:string}[]>([])
  // Une version compte si l'on y a vraiment tracé : quelques points isolés sont des clics, pas un croquis.
  const versionsCroquis=[...new Set(dessins.filter(n=>n.forme!=='Objet'&&n.points.length>=5).map(n=>n.version))].join(',')
  useEffect(()=>{
    if(!commandes||mode!=='Annoter'||!versionsCroquis){illustrer([]);return}
    let vivant=true
    Promise.all(versionsCroquis.split(',').map(Number).map(async version=>({version,png:await esquissePng(dessins,version)})))
      .then(r=>{if(vivant)illustrer(r)}).catch(e=>afficher(String(e)))
    return ()=>{vivant=false}
  },[commandes,mode,versionsCroquis])
  async function ajouterComposant(component:string,parentId:string,position:number,proprietes:object){
    const avant=new Set(liste.map(c=>c.id))
    const r=await composer({operation:'ajouter_composant',component,parent:parentId,position,proprietes})
    if(!r)return afficher('Ce composant demande des réglages précis : décrivez-le dans le chat.')
    const {components}=await appeler('lire_surface',{surfaceId})
    const nouveau=components.find((c:ElementUI)=>c.id===parentId)?.enfants?.find((id:string)=>!avant.has(id))
    if(nouveau)proposer({id:nouveau,version:r.numero,ecran:surfaceId})
  }
  if(commandes){
    const outils=[['Modifier','Montrer','Montrer'],['Dessiner','Annoter','Annoter'],['Tester la page','Utiliser','Utiliser']] as const
    const outilsDessin=formes.filter(f=>f!=='Objet')
    return <>
    {illustration&&<Illustration key={illustration} surfaceId={surfaceId} id={illustration} alternativeInitiale={String(liste.find(c=>c.id===illustration)?.alternative??'')} fermer={()=>ouvrirIllustration(undefined)} applique={()=>void actualiser()}/>}
      <div ref={zone} hidden/>
      <nav className="outils segments outils-edition" aria-label="Outil">{outils.map(([nom,valeur,icone])=>
        <button key={valeur} disabled={dictee&&valeur==='Utiliser'} aria-pressed={mode===valeur} onClick={()=>{
          if(valeur==='Utiliser')viser(undefined)
          if(valeur==='Montrer')void projet?.piloter({mode:'Montrer',deplacement:true})
          else if(valeur==='Annoter'&&(forme==='Objet'||forme==='Sélection'))void projet?.piloter({mode:'Annoter',forme:'Dessin'})
          else changer(valeur)
        }}><Icone nom={icone}/>{nom}</button>)}</nav>
      {dictee&&<strong className="dictee">Dictée · désignez les éléments</strong>}
      {ecarts.map(({id,version})=>{
        const bloc=liste.find(c=>c.id===id)
        return <div key={id+version} className="outils hors-selection" role="status">
          <span>{bloc?intitule(bloc):id} a été modifié en dehors de votre sélection.</span>
          <button onClick={()=>signaler(es=>es.filter(e=>e.id!==id||e.version!==version))}>Garder</button>
          <button onClick={()=>faire('annuler',{id,version})}>Annuler ce changement</button>
        </div>
      })}
      {mode==='Utiliser'&&<div className="panneau-mode">
        <p className="vide">L’aperçu se comporte comme le site : cliquez les liens et les boutons pour suivre le parcours.</p>
        <button className="primaire" onClick={()=>void projet?.piloter({mode:'Montrer',deplacement:true})}><Icone nom="Montrer"/>Revenir à la modification</button>
      </div>}
      {mode==='Montrer'&&<div className="panneau-mode">
        {selection.length>1&&<p className="vide">{selection.length} éléments sélectionnés. « Modifier par chat » les envoie ensemble.</p>}
        {choix?<Fiche surfaceId={surfaceId} choix={choix} schema={schema} lien={lien} liste={liste} parent={parent} viser={viser} faire={faire} composer={composer}
          demander={()=>demander('')} dupliquer={()=>void dupliquer(choix.id)} supprimer={()=>faire('retirer_composant',{id:choix.id})}
          modifier={(k,v)=>modifier(k,v,choix.id)} illustrer={Object.hasOwn(choix,'source')&&Object.hasOwn(choix,'alternative')?()=>ouvrirIllustration(choix.id):undefined}/>
          :<p className="vide">Touchez un élément dans l’aperçu pour le modifier. Glissez-le pour le déplacer : un repère montre où il arrivera.</p>}
        <Ajout catalogue={catalogue} apres={choix} liste={liste} parent={parent} ajouter={(c,p,i,props)=>void ajouterComposant(c,p,i,props)}/>
        <div className="bascules">
          <label><input type="checkbox" checked={multiple} onChange={e=>cumuler(e.target.checked)}/>Sélection multiple</label>
          <label><input type="checkbox" checked={numeros} onChange={e=>numeroter(e.target.checked)}/>Repères</label>
        </div>
        <details className="structure" open={!choix}><summary><Icone nom="Structure"/>Structure de la page</summary><ul>{arbre('root')}</ul></details>
      </div>}
      {mode==='Annoter'&&<div className="panneau-mode">
        {generer&&bilan?<div className="esquisse">
          <p>Dessinez dans la maquette. {pilotage?.esquisse?.page===surfaceId?'Le micro enregistre vos explications.':'Vous pouvez ajouter des commentaires sous chaque tracé ou activer le micro.'}</p>
          <button className="primaire" disabled={!dessins.some(n=>n.version===bilan.numero&&n.forme!=='Objet'&&n.points.length)} onClick={()=>generer()}>Terminer et générer la page</button>
        </div>:<div className="dessin-choix">
          <p className="vide">Dessinez sur l’aperçu pour annoter cette page ou choisissez « Nouvelle esquisse » pour partir sur une autre page.</p>
        </div>}
        <fieldset className="choix"><legend>Tracé</legend><div className="segments traces">
          {[...outilsDessin,'Objet'].map(f=><button key={f} aria-pressed={forme===f} onClick={()=>outil(f)}>{f==='Objet'?'Annoter un élément':f}</button>)}</div></fieldset>
        {croquis.length>0&&<section className="croquis"><h3 className="sous-titre">Croquis de cette page</h3>
          {croquis.map(({version,png})=><figure key={version}><img src={'data:image/png;base64,'+png} alt={'Croquis de la version '+version}/>
            <figcaption>{version===bilan?.numero?'Sur la page actuelle':'Dessiné sur la version '+version+', avant génération'}</figcaption></figure>)}
        </section>}
        {dessins.some(n=>n.fil.length||n.version===bilan?.numero)&&<h3 className="sous-titre">Annotations</h3>}
        {dessins.map((n,i)=>(n.fil.length>0||n.version===bilan?.numero)&&<section className="note" key={i}>
          <button disabled={n.version!==bilan?.numero} onClick={()=>choisir(n.cibles)}><span className="indice">{i+1}</span> {n.forme==='Objet'?(liste.find(c=>c.id===n.cibles[0]?.id)?intitule(liste.find(c=>c.id===n.cibles[0]?.id)!):n.cibles[0]?.id):n.forme} <small>v{n.version}</small></button>
          {n.fil.map((texte,j)=><p key={j}>{texte}</p>)}
          {commentaire(n,i)}
        </section>)}
        {Object.keys(notes).length>0&&<button onClick={()=>{demander(Object.entries(notes).map(([id,t])=>id+' · '+t).join('\n'));viser(undefined)}}>Envoyer les remarques au chat</button>}
      </div>}
    </>
  }
  return <>
    {commandes&&<>
      <nav className="outils segments outils-edition" aria-label="Outil">{([['Utiliser','Utiliser',mode==='Utiliser'],['Sélection','Montrer',mode==='Montrer'&&!glissable],
        ['Déplacer','Déplacer',glissable],['Annoter','Annoter',mode==='Annoter']] as const).map(([nom,icone,presse])=>
        <button key={nom} disabled={dictee&&(nom==='Utiliser'||nom==='Déplacer')} aria-pressed={presse} onClick={()=>{
          if(nom==='Utiliser'){changer('Utiliser');viser(undefined)}
          else if(nom==='Annoter')changer('Annoter')
          else{changer('Montrer');autoriser(nom==='Déplacer')}
        }}><Icone nom={icone}/>{nom}</button>)}</nav>
      {dictee&&<strong className="dictee">Dictée · désignez les éléments</strong>}
      {actif&&<div className="bascules">
        <label><input type="checkbox" checked={numeros} onChange={e=>numeroter(e.target.checked)}/>Repères</label>
        {<label><input type="checkbox" checked={multiple} onChange={e=>cumuler(e.target.checked)}/>Sélection multiple</label>}
        {mode==='Annoter'&&<select aria-label="Tracé" value={forme} onChange={e=>outil(e.target.value)}>
          {formes.map(f=><option key={f} value={f}>{f==='Objet'?'Sélection objet':f}</option>)}</select>}
      </div>}
      {glissable&&<p className="consigne">Glissez un élément dans l’aperçu. Lâchez-le à côté d’un autre, à sa hauteur, pour les mettre sur la même ligne.</p>}
    </>}
    {!rendu&&!commandes&&<nav className="outils" aria-label="Modes">
      {!duo&&surfaces.length>0&&<select aria-label="Écran" value={surfaceId} onChange={e=>{
        principal();lister([]);resumer(undefined);signaler([]);surface(e.target.value)
      }}>{[...new Set(['ecran',...surfaces])].map(id=><option key={id}>{id}</option>)}</select>}
      {modes.map(m=><button key={m} disabled={dictee&&m===modes[0]} aria-pressed={mode===m} onClick={()=>{changer(m);if(m===modes[0])viser(undefined)}}><Icone nom={m}/>{commandes&&m==='Montrer'?'Sélection':m}</button>)}
      {duo&&mode==='Montrer'&&<button disabled={dictee} aria-pressed={glissable} onClick={()=>autoriser(!deplacement)}><Icone nom="Déplacer"/>Déplacer</button>}
      {dictee&&<strong>Dictée · désignez les éléments</strong>}
      {mode==='Annoter'&&<select aria-label="Tracé" value={forme} onChange={e=>outil(e.target.value)}>
        {formes.map(f=><option key={f} value={f}>{f==='Objet'?'Sélection objet':f}</option>)}</select>}
      <button aria-pressed={numeros} onClick={()=>numeroter(!numeros)}><Icone nom="Repères"/>Repères</button>
      {insertion&&<output className="indication-depot">{directions[cote]} · {insertion}</output>}
      {!commandes&&bilan&&<><span>v{bilan.numero} · {bilan.touches.length>4?bilan.touches.length+' éléments':bilan.touches.join(', ')}</span>
        <button disabled={dictee||bilan.numero<2} onClick={()=>faire('annuler',{})}><Icone nom="Annuler"/>Annuler</button></>}
      {!commandes&&duo&&actif&&<button className="volet" aria-label="Propriétés" title={panneau?'Fermer les propriétés':'Ouvrir les propriétés'}
        aria-expanded={panneau} onClick={()=>{if(panneau)cumuler(false);deplier(!panneau)}}><Icone nom="Propriétés"/></button>}
    </nav>}
    {!projet&&bilan&&<Variantes key={surfaceId} surfaceId={surfaceId} surfaces={surfaces} version={bilan.numero} cible={cible}/>}
    {glissable&&zone.current&&(choix
      ?<Dimensions key={surfaceId+'-'+choix.id+'-'+bilan?.numero} scene={zone.current} bloc={choix} parents={parents} appliquer={composer}
        ajouter={rendu&&choix.id!=='root'?()=>diffuser({type:'ajouter'}):undefined}/>
      :!commandes&&<div className="outils dimensions">Sélectionnez un élément pour le redimensionner. Déposez-le sur un bord latéral pour partager la ligne.</div>)}
    {!projet&&<Decisions surfaceId={surfaceId}/>}
    {!rendu&&ecarts.map(({id,version})=>{
      const bloc=liste.find(c=>c.id===id)
      const nom=[bloc?.titre,bloc?.libelle,bloc?.texte,bloc?.pageCourante,bloc?.component].find(v=>typeof v==='string')
      return <div key={id+version} className="outils hors-selection" role="status">
        <span>« {nom||id} » a été modifié en dehors de votre sélection.</span>
        <button onClick={()=>signaler(es=>es.filter(e=>e.id!==id||e.version!==version))}>Garder</button>
        <button aria-label={'Annuler '+id} onClick={()=>faire('annuler',{id,version})}>Annuler ce changement</button>
      </div>
    })}
    <div className={actif?(duo?'edition duo':'edition'):''}>
      {commandes?<div ref={zone} hidden/>:<div key={surfaceId} ref={zone} className="scene" data-glisse={glisse||undefined} onClickCapture={e=>{
        // La navigation reste celle de Shape. Le guide relève la cible avant l'action
        // puis la page renvoyée par le serveur, et conserve les interactions ordinaires.
        const elClic=e.target as Element
        const ancre=elClic.closest('a[href]') as HTMLAnchorElement|null
        if(rendu&&!actif){
          const interaction=interactionLiee(elClic,surfaceId,pilotage?.liens??[])
          const destination=interaction?.destination??(ancre&&destinationAncre(ancre.getAttribute('href')??'',pilotage?.pages??[]))
          const controle=elClic.closest('button,input,textarea,select,a,summary,[role=button],[role=tab],[role=checkbox],[role=radio],[contenteditable=true]')
          const id=interaction?.element??localiser(elClic)?.id
          const composant=liste.find(c=>c.id===id)
          const repere=id&&pilotage&&{
            page:surfaceId,nomPage:pilotage.pages.find(p=>p.id===surfaceId)?.nom??surfaceId,composant:id,
            nom:composant?.libelle??composant?.titre??composant?.component??id,revision:pilotage.revision,version:bilan?.numero??null
          }
          const enregistre=repere&&controle&&!controle.closest(':disabled,[aria-disabled=true]')&&enregistrerParcours
          const type=destination?lienExterne(destination)?'externe':'navigation':'controle'
          const etape=enregistre?enregistre(repere,type,controle):undefined
          if(destination){
            e.preventDefault();if(interaction)e.stopPropagation()
            if(lienExterne(destination))window.open(destination,'_blank','noopener,noreferrer')
            else{
              const dernier=destination==='@retour'?pilotage?.pile?.at(-1)??pilotage?.pages[0]?.id:destination
              if(dernier){
                const naviguer=()=>void projet.piloter({active:dernier,...destination==='@retour'&&{retour:true}}).then(r=>etape?.confirmer(r?.active?{id:r.active,nom:r.pages.find(p=>p.id===r.active)?.nom??r.active}:undefined))
                if(etape)void etape.image.then(naviguer);else naviguer()
              }else etape?.confirmer()
            }
            return
          }
          if(ancre)e.preventDefault()
          return
        }
        // Un vrai lien de la maquette ne fait jamais quitter l'atelier.
        if(ancre)e.preventDefault()
        if(!actif&&!e.altKey&&!option.current)return
        const direct=e.altKey||option.current||mode==='Annoter'&&forme==='Objet'&&!multiple&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey
        const el=direct?document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.closest('[data-noeud]')):e.target as Element
        const point=el&&localiser(el)
        if(!point)return
        // Un clic dans le vide retire la sélection au lieu de choisir la page entière.
        // Le fond d'un bloc de mise en page (des enfants, aucun texte à lui) compte aussi comme du vide.
        const noeud=liste.find(c=>c.id===point.id)
        const vide=point.id==='root'||!!noeud?.enfants&&!Object.entries(noeud).some(([k,v])=>!['id','component'].includes(k)&&typeof v==='string'&&/\s|\p{Lu}/u.test(v.trim()))
        if(vide&&!direct&&!multiple&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();e.stopPropagation();choisir([]);return}
        e.preventDefault();e.stopPropagation()
        if(direct&&bilan&&el){
          changer('Annoter')
          outil('Objet')
          ajouter({forme:'Objet',points:[],version:bilan.numero,cibles:[point],fil:[]})
          return
        }
        if(glissable&&!multiple&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!point.chemin?.startsWith('lignes/')&&!point.chemin?.startsWith('entetes/')){
          viser(point.id);return
        }
        const reste=selection.filter(c=>c.id!==point.id||c.chemin!==point.chemin)
        choisir(multiple||e.shiftKey||e.metaKey||e.ctrlKey?(reste.length===selection.length?[...reste,point]:reste):[point])
      }} onDoubleClickCapture={editer}
        onDragStart={e=>{const id=identifiant(e);if(id&&id!=='root'&&glissable){e.dataTransfer.setData('text/plain',id);glisser(id)}}}
        onDragOver={e=>{if(glisse){e.preventDefault();const {id,sens}=position(e);orienter(sens);inserer(id&&id!==glisse&&parent(id)?id:'');pointer({x:e.clientX,y:e.clientY})}}}
        onDrop={e=>{if(glisse){e.preventDefault();const {id,sens}=position(e);deposer(id,sens)}}}
        onDragEnd={()=>{inserer('');glisser('');pointer(undefined)}}>
        {insertion&&pointeur&&liste.some(c=>c.id===insertion)&&<output className="bulle-depot" style={{left:pointeur.x+16,top:pointeur.y+16}}>
          {directions[cote]} de : {intitule(liste.find(c=>c.id===insertion)!)}</output>}
        <Direct capture={rendu?surfaceId:undefined} catalogue={catalogue} action={action} maj={maj} reperes={numeros&&(!rendu||actif)}/>
        {mode==='Annoter'&&bilan&&<Calque forme={forme} notes={dessins} version={bilan.numero}
          ajouter={ajouter}/>}
      </div>}
      {!rendu&&mode==='Annoter'&&!panneau&&editionNote!==undefined&&dessins[editionNote]&&
        <div className="outils note rapide" key={editionNote} onKeyDown={e=>{if(e.key==='Escape')noter(undefined)}}>
          <span className="indice">{editionNote+1}</span>{commentaire(dessins[editionNote],editionNote)}
          <button aria-label="Fermer la saisie" onClick={()=>noter(undefined)}>×</button>
        </div>}
      {!rendu&&actif&&panneau&&<aside className="inspecteur">
        {duo&&!(commandes&&mode==='Montrer')&&<h2>{mode==='Annoter'?'Annotations':'Propriétés'}</h2>}
        {!commandes&&duo&&<div className="raccourci"><kbd>Option</kbd> + clic pour annoter</div>}
        {!commandes&&<label><input type="checkbox" checked={multiple} onChange={e=>cumuler(e.target.checked)}/> Sélection multiple · Maj + clic</label>}
        {commandes&&mode==='Montrer'&&!choix&&<p className="vide">Touchez un élément dans l’aperçu, ou choisissez-le dans la structure ci-dessous.</p>}
        {commandes&&mode==='Montrer'&&choix&&<nav className="fil" aria-label="Emplacement">{[...parents].reverse().map(p=>
          <button key={p.id} title={p.id} onClick={()=>viser(p.id)}>{intitule(p).split(' · ')[0]}</button>)}</nav>}
        {(!duo||selection.length>1||/^(lignes|entetes)\//.test(selection[0]?.chemin??''))&&<ol className="selection">{selection.map(c=><li key={c.id+c.chemin}>{c.id} {c.chemin}</li>)}</ol>}
        {!commandes&&(!duo||mode!=='Annoter')&&cible&&parent(cible)&&<button onClick={()=>viser(parent(cible)?.id)}>{commandes?'↑ '+(parent(cible)?.id==='root'?'Toute la page':parent(cible)?.id):'Parent · '+parent(cible)?.id}</button>}
        {choix&&(!duo||mode!=='Annoter'||forme!=='Objet')&&<><b>{commandes?<>{intitule(choix)}<small>{choix.id}</small></>:choix.component+' · '+choix.id}</b>
          {mode==='Montrer'&&dictee?<p>La sélection accompagne la dictée.</p>:mode==='Montrer'?<div key={choix.id+'-'+bilan?.numero}>
            {commandes&&(()=>{
              const freres=parent(choix.id)?.enfants??[],i=freres.indexOf(choix.id)
              return <div className="actions-element">
                <button className="primaire chat" onClick={()=>demander('')}><Icone nom="Discussion"/>Modifier par chat</button>
                {i>=0&&<>
                  <button disabled={i<=0} onClick={()=>bouger(choix.id,-1)}><Icone nom="Monter"/>Monter</button>
                  <button disabled={i>=freres.length-1} onClick={()=>bouger(choix.id,1)}><Icone nom="Descendre"/>Descendre</button>
                  <button disabled={i<=0} onClick={()=>composer({operation:'placer',id:choix.id,repere:freres[i-1],cote:'droite'})}><Icone nom="Côte"/>À droite du précédent</button>
                  <button disabled={i>=freres.length-1} onClick={()=>composer({operation:'placer',id:choix.id,repere:freres[i+1],cote:'gauche'})}><Icone nom="Côte"/>À gauche du suivant</button>
                  <button onClick={()=>void dupliquer(choix.id)}><Icone nom="Dupliquer"/>Dupliquer</button>
                  <button className="retirer" onClick={()=>faire('retirer_composant',{id:cible})}><Icone nom="Supprimer"/>Supprimer</button>
                </>}
              </div>
            })()}
            {!commandes&&<div className="outils">
              <Inspecteur key={choix.id} surfaceId={surfaceId} id={choix.id}/>
              {!document.documentElement.hasAttribute('data-autonome')&&<button onClick={()=>{
                const champ=document.querySelector<HTMLTextAreaElement>('.conversation textarea')
                if(commandes)demander('')
                else if(champ)champ.focus()
                else if(!ouvrir('chat',surfaceId))afficher('Autorisez les fenêtres pour cet atelier.')
              }}>{commandes?'Modifier par chat':'Demander…'}</button>}
              {parent(choix.id)&&<>
                {(!commandes||glissable)&&<><button disabled={!glissable} onClick={()=>bouger(choix.id,-1)}>Monter</button><button disabled={!glissable} onClick={()=>bouger(choix.id,1)}>Descendre</button></>}
                <button className="retirer" onClick={()=>faire('retirer_composant',{id:cible})}>Supprimer</button></>}
            </div>}
            {commandes&&<h3 className="sous-titre">Contenu</h3>}
            {variantes.map(([k,v])=><label key={k}>{commandes?champ(k):k}
              <select aria-label={k} value={choix[k]??''} onChange={e=>modifier(k,e.target.value)}>
                <option disabled value="">Choisir</option>{v.enum.map((x:string)=><option key={x}>{x}</option>)}
              </select></label>)}
            {Object.keys(schema).filter(k=>!['component','largeurPct','hauteurMin','rotation'].includes(k)&&['number','string'].includes(typeof choix[k])&&!schema[k].enum).map(k=>
              commandes&&typeof choix[k]==='string'&&choix[k].length>40
                ?<label key={k} className="long">{champ(k)}<textarea aria-label={k} defaultValue={choix[k]} rows={3}
                  onBlur={e=>{if(e.target.value!==choix[k])modifier(k,e.target.value)}}/></label>
                :<label key={k}>{commandes?champ(k):k}<input aria-label={k} defaultValue={choix[k]} type={typeof choix[k]==='number'?'number':'text'}
                onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
                onBlur={e=>{if(e.target.value!==String(choix[k]))modifier(k,typeof choix[k]==='number'?Number(e.target.value):e.target.value)}}/></label>)}
            {commandes&&<label>Rotation (°)<input type="number" key={choix.id} min="-360" max="360" defaultValue={choix.rotation??0}
              onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
              onBlur={e=>{if(e.target.validity.valid&&Number(e.target.value)!==(choix.rotation??0))modifier('rotation',Number(e.target.value))}}/></label>}
          </div>:duo&&forme==='Objet'?null:<textarea aria-label="Remarque" placeholder="Remarque sur la sélection" value={notes[choix.id]??''}
            onChange={e=>partager({remarques:{...notes,[choix.id]:e.target.value}})}/>}
        </>}
        {mode==='Annoter'&&(!duo||forme!=='Objet')&&<button onClick={()=>{demander(Object.entries(notes).map(([id,t])=>id+' · '+t).join('\n'));viser(undefined)}}>Regrouper les remarques</button>}
        {mode==='Annoter'&&generer&&bilan&&(()=>{
          const formesDessinees=dessins.filter(n=>n.version===bilan.numero&&n.forme!=='Objet'&&n.points.length)
          return <div className="esquisse">
            <p>Dessinez les blocs de la page dans l’aperçu en décrivant à voix haute ce que chacun contient. Pour terminer, cliquez sur le micro ou sur le bouton ci-dessous.</p>
            <button className="primaire" disabled={!formesDessinees.length} onClick={()=>generer()}>
              Terminer et générer la page</button>
          </div>
        })()}
        {mode==='Annoter'&&dessins.map((n,i)=><section className="note" key={i}>
          <button disabled={n.version!==bilan?.numero} onClick={()=>choisir(n.cibles)}><span className="indice">{i+1}</span> {n.forme==='Objet'?n.cibles[0]?.id:n.forme} <small>v{n.version}</small></button>
          {n.fil.map((texte,j)=><p key={j}>{texte}</p>)}
          {commentaire(n,i)}
        </section>)}
        {commandes?<details className="structure" open={!choix}><summary><Icone nom="Structure"/>Structure de la page</summary><ul>{arbre('root')}</ul></details>:<>
        <h3><Icone nom="Structure"/>Structure</h3><small>{glissable?'Glisser avant la cible ou Alt + ↑ / ↓':'Cliquez pour sélectionner'}</small>
        <ul>{arbre('root')}</ul></>}
      </aside>}
    </div>
  </>
}
