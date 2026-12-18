import {Inspecteur} from './Inspecteur'
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import type {Catalog} from '@a2ui/web_core'
import {Icone} from './Icone'
import {diffuser,useCanal} from './canal'

export type ElementUI={id:string,component:string,enfants?:string[],[k:string]:any}
// Noms des propriétés dans la télécommande ; les autres gardent leur nom, en mots.
const champs:Record<string,string>={libelle:'Libellé',legende:'Légende',alternative:'Alternative textuelle',source:'Adresse de l’image',priorite:'Priorité'}
const enMots=(n:string)=>n.replace(/(\p{Ll})(\p{Lu})/gu,(_,a,b)=>a+' '+b.toLowerCase())
export const champ=(k:string)=>champs[k]??enMots(k[0].toUpperCase()+k.slice(1))
export const nomComposant=enMots
// Les valeurs du contrat sont écrites sans accents : l'affichage les rétablit.
const accents:Record<string,string>={legere:'légère',tres:'très',creme:'crème',succes:'succès',etroite:'étroite',elevee:'élevée',ecran:'écran'}
const valeur=(v:string)=>{const t=v.split('-').map(m=>accents[m]??m).join(' ');return t[0]?.toUpperCase()+t.slice(1)}
// Dans l'arbre : le composant en mots, puis son premier texte lisible. L'identifiant technique reste au survol.
export function intitule(c:ElementUI){
  const nom=enMots(c.component)
  const lisible=(v:unknown):v is string=>typeof v==='string'&&!!v.trim()&&!/^(#|\/|https?:|data:)/.test(v)
  // Les champs de texte usuels d'abord, même d'un seul mot ; sinon le premier texte qui ressemble à une phrase.
  const texte=['texte','titre','libelle','legende','nom'].map(k=>c[k]).find(lisible)
    ??Object.entries(c).find(([k,v])=>!['id','component'].includes(k)&&lisible(v)&&/\s|\p{Lu}/u.test(v.trim()))?.[1] as string|undefined
  return texte?nom+' · « '+(texte.length>34?texte.slice(0,33).trimEnd()+'…':texte)+' »':nom
}
// Propriétés de mise en page (« Place et taille ») et d'aspect (« Apparence »), jamais parmi le contenu.
const apparence=['fond','ombre','rotation']
const placement=['component','enfants','largeur','largeurPct','hauteurMin',...apparence]
// Survoler une action surligne dans l'aperçu ce qu'elle va toucher.
export const viseur=(id?:string)=>({onMouseEnter:()=>diffuser({type:'survol',id}),onMouseLeave:()=>diffuser({type:'survol'}),
  onFocus:()=>diffuser({type:'survol',id}),onBlur:()=>diffuser({type:'survol'})})
const texteLibre=(s:any)=>s?.type==='string'&&!s.enum||s?.oneOf?.some((o:any)=>o.type==='string')||['number','integer'].includes(s?.type)

type Outils={liste:ElementUI[],parent:(id:string)=>ElementUI|undefined,viser:(id?:string)=>void,
  faire:(op:string,args:object)=>Promise<any>,composer:(op:object|object[])=>Promise<any>|undefined}
// Ce que déplacent Monter et Descendre : l'élément, ou le premier bloc qui l'entoure et a des voisins.
export function blocMobile(id:string,parent:Outils['parent']){
  let b=id
  for(let p=parent(b);p&&p.id!=='root'&&(p.enfants?.length??0)<2&&parent(p.id);p=parent(b))b=p.id
  return b
}

export function Fiche({surfaceId,choix,schema,lien,demander,dupliquer,supprimer,modifier,illustrer,...o}:Outils&{surfaceId:string,choix:ElementUI,schema:Record<string,any>,lien?:ReactNode,
  demander:()=>void,dupliquer:()=>void,supprimer:()=>void,modifier:(cle:string,valeur:any)=>void,illustrer?:()=>void}){
  const {liste,parent,viser}=o
  const parents:ElementUI[]=[]
  for(let n=parent(choix.id);n;n=parent(n.id))parents.push(n)
  const cles=Object.keys(schema).filter(k=>!placement.includes(k))
  const choisis=cles.filter(k=>schema[k].enum)
  const libres=cles.filter(k=>!schema[k].enum&&(['string','number'].includes(typeof choix[k])||texteLibre(schema[k])))
  const remplis=libres.filter(k=>['string','number'].includes(typeof choix[k]))
  const vides=libres.filter(k=>!remplis.includes(k))
  useEffect(()=>()=>{diffuser({type:'survol'})},[choix.id])
  const liste_=(k:string)=>{
    const options:string[]=schema[k].enum
    return options.length<=4
      ?<fieldset key={k} className="choix"><legend>{champ(k)}</legend><div className="segments">
        {options.map(x=><button key={x} aria-pressed={choix[k]===x} onClick={()=>modifier(k,x)}>{valeur(x)}</button>)}</div></fieldset>
      :<label key={k}>{champ(k)}<select aria-label={champ(k)} value={choix[k]??''} onChange={e=>modifier(k,e.target.value)}>
        <option value="" disabled>Par défaut</option>{options.map(x=><option key={x} value={x}>{valeur(x)}</option>)}</select></label>
  }
  function saisie(k:string){
    const nombre=typeof choix[k]==='number'||['number','integer'].includes(schema[k]?.type)
    const fin=(e:React.FocusEvent<HTMLInputElement|HTMLTextAreaElement>)=>{
      const v=nombre?Number(e.target.value):e.target.value
      if(String(v)!==String(choix[k]??''))modifier(k,v)
    }
    return typeof choix[k]==='string'&&choix[k].length>40
      ?<label key={k} className="long">{champ(k)}<textarea aria-label={champ(k)} defaultValue={choix[k]} rows={3} onBlur={fin}/></label>
      :<label key={k}>{champ(k)}<input aria-label={champ(k)} defaultValue={choix[k]??''} type={nombre?'number':'text'}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={fin}/></label>
  }
  return <section className="fiche-element" key={choix.id}>
    <nav className="fil" aria-label="Emplacement">{[...parents].reverse().map(p=>
      <button key={p.id} title={'Sélectionner '+intitule(p)} onClick={()=>viser(p.id)}>{p.id==='root'?'Toute la page':enMots(p.component)}</button>)}</nav>
    <h2 className="nom-element">{(()=>{
      // Le premier texte libre nomme l'élément, même d'un seul mot.
      const k=remplis.find(x=>typeof choix[x]==='string'&&choix[x].trim()&&!/^(#|\/|https?:|data:)/.test(choix[x]))
      const t=k?choix[k].trim():''
      return k?enMots(choix.component)+' · « '+(t.length>34?t.slice(0,33).trimEnd()+'…':t)+' »':intitule(choix)
    })()}</h2>
    <div className="actions-element">
      <button className="primaire chat" onClick={demander}><Icone nom="Discussion"/>Modifier par chat</button>
      {illustrer&&<button onClick={illustrer}>Générer une illustration</button>}
      <Inspecteur key={surfaceId+'/'+choix.id} surfaceId={surfaceId} id={choix.id}/>
      {choix.id!=='root'&&<>
        <button onClick={dupliquer} {...viseur(choix.id)}><Icone nom="Dupliquer"/>Dupliquer</button>
        <button className="retirer" onClick={supprimer} {...viseur(choix.id)}><Icone nom="Supprimer"/>Supprimer</button>
      </>}
    </div>
    {(choisis.length>0||libres.length>0||lien)&&<>
      <h3 className="sous-titre">Contenu</h3>
      <p className="astuce">Double-cliquez un texte dans l’aperçu pour l’écrire directement.</p>
      {choisis.map(liste_)}
      {remplis.map(saisie)}
      {lien}
      {vides.length>0&&<details className="autres"><summary>Autres champs ({vides.length})</summary>{vides.map(saisie)}</details>}
    </>}
    {choix.id!=='root'&&<Place choix={choix} schema={schema} modifier={modifier} {...o}/>}
    {apparence.some(k=>k in schema)&&<>
      <h3 className="sous-titre">Apparence</h3>
      {apparence.filter(k=>schema[k]?.enum).map(liste_)}
      {'rotation' in schema&&<label className="mesure">Rotation (°)
        <input type="number" min="-360" max="360" defaultValue={choix.rotation??0} key={'r'+choix.rotation}
          onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
          onBlur={e=>{if(e.target.validity.valid&&Number(e.target.value)!==(choix.rotation??0))modifier('rotation',Number(e.target.value))}}/></label>}
    </>}
  </section>
}

const parts=[[3,'¼'],[4,'⅓'],[6,'½'],[8,'⅔'],[9,'¾']] as const
function Place({choix,schema,modifier,liste,parent,faire,composer}:Outils&{choix:ElementUI,schema:Record<string,any>,modifier:(cle:string,valeur:any)=>void,illustrer?:()=>void}){
  const bloc=liste.find(c=>c.id===blocMobile(choix.id,parent))!
  const freres=parent(bloc.id)?.enfants??[],i=freres.indexOf(bloc.id)
  const horizontal=typeof bloc.largeur==='number'
  const conteneur=parent(bloc.id)
  // Premier ou dernier de son groupe, l'élément en sort : il passe avant ou après le groupe.
  const sortir=!horizontal&&!!conteneur&&conteneur.id!=='root'
  const bouger=(sens:number)=>(sens<0?i>0:i<freres.length-1)
    ?faire('deplacer_composant',{id:bloc.id,parent:conteneur!.id,position:i+sens})
    :composer({operation:'placer',id:bloc.id,repere:conteneur!.id,cote:sens<0?'avant':'apres'})
  // Ordre de lecture de la page, sans l'élément, ce qu'il contient ni ce qui le contient.
  const ordre:{c:ElementUI,niveau:number}[]=[]
  const ancetres=new Set<string>()
  for(let p=parent(choix.id);p;p=parent(p.id))ancetres.add(p.id)
  const parcourir=(id:string,niveau:number)=>{
    const c=liste.find(x=>x.id===id)
    if(!c||id===choix.id)return
    if(!ancetres.has(id))ordre.push({c,niveau})
    c.enfants?.forEach(e=>parcourir(e,niveau+1))
  }
  parcourir('root',0)
  const tous=(()=>{const r:string[]=[];const f=(id:string)=>{r.push(id);liste.find(x=>x.id===id)?.enfants?.forEach(f)};f('root');return r})()
  const apres=ordre.find(x=>!x.c.enfants&&tous.indexOf(x.c.id)>tous.indexOf(choix.id))??ordre.find(x=>!x.c.enfants)
  const [cote,orienter]=useState('droite')
  const [repere,choisirRepere]=useState(apres?.c.id??'')
  const col=[choix,...(()=>{const r:ElementUI[]=[];for(let p=parent(choix.id);p;p=parent(p.id))r.push(p);return r})()]
    .find(c=>typeof c.largeur==='number'&&c.enfants)
  const ligne=col&&parent(col.id)
  const enLigne=!!ligne&&(ligne.enfants?.length??0)>1
  const maximum=13-(ligne?.enfants?.length??1)
  return <>
    <h3 className="sous-titre">Place et taille</h3>
    <div className="ordre">
      <button disabled={i<=0&&!sortir} onClick={()=>bouger(-1)} {...viseur(bloc.id)}><Icone nom={horizontal?'Gauche':'Monter'}/>{horizontal?'Vers la gauche':'Monter'}</button>
      <button disabled={i<0||i>=freres.length-1&&!sortir} onClick={()=>bouger(1)} {...viseur(bloc.id)}><Icone nom={horizontal?'Droite':'Descendre'}/>{horizontal?'Vers la droite':'Descendre'}</button>
    </div>
    {bloc.id!==choix.id&&<p className="astuce">Ces deux boutons déplacent le bloc qui contient l’élément : {intitule(bloc)}.</p>}
    <form className="placer" {...viseur(repere)} onSubmit={e=>{e.preventDefault();if(repere)composer({operation:'placer',id:choix.id,repere,cote})}}>
      <label>Placer l’élément
        <select aria-label="Côté" value={cote} onChange={e=>orienter(e.target.value)}>
          <option value="droite">à droite de</option><option value="gauche">à gauche de</option>
          <option value="avant">au-dessus de</option><option value="apres">en dessous de</option>
        </select></label>
      <select aria-label="Repère" value={repere} onChange={e=>choisirRepere(e.target.value)}>
        {ordre.filter(x=>x.c.id!=='root').map(({c,niveau})=><option key={c.id} value={c.id}>{' '.repeat(Math.max(0,niveau-1))+intitule(c)}</option>)}
      </select>
      <button className="primaire" disabled={!repere}>Placer</button>
    </form>
    {enLigne&&<fieldset className="choix"><legend>Part de sa ligne</legend><div className="segments">
      {parts.map(([n,t])=><button key={n} disabled={n>maximum} aria-pressed={col!.largeur===n} onClick={()=>composer({operation:'repartir',id:col!.id,largeur:n})} {...viseur(col!.id)}>{t}</button>)}
      <button onClick={()=>composer({operation:'repartir',id:col!.id,largeur:0})}>Égales</button></div>
      <button className="seul" onClick={()=>composer({operation:'placer',id:choix.id,repere:ligne!.id,cote:'apres'})}>Mettre seul sur une ligne, en dessous</button>
    </fieldset>}
    {'largeurPct' in schema&&<fieldset className="choix"><legend>Largeur dans son bloc</legend><div className="segments">
      {[[0,'Auto'],[25,'¼'],[50,'½'],[75,'¾'],[100,'Toute']].map(([n,t])=>
        <button key={n} aria-pressed={(choix.largeurPct??0)===n} onClick={()=>modifier('largeurPct',n)}>{t}</button>)}</div></fieldset>}
    {'hauteurMin' in schema&&<label className="mesure">Hauteur minimale (px)
      <input type="number" min="0" max="10000" placeholder="Auto" defaultValue={choix.hauteurMin||''} key={'h'+choix.hauteurMin}
        onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
        onBlur={e=>{const v=Number(e.target.value)||0;if(e.target.validity.valid&&v!==(choix.hauteurMin??0))modifier('hauteurMin',v)}}/></label>}
  </>
}

// Propriétés minimales qui satisfont le contrat : un libellé pour chaque texte requis, la première valeur d'une liste fermée.
function minimum(api:any):Record<string,unknown>|undefined{
  const props:Record<string,unknown>={}
  // Le premier texte requis porte le nom du composant, les suivants le nom de leur champ.
  const texte=(k:string)=>Object.values(props).some(v=>typeof v==='string'&&v===enMots(api.name))?champ(k):enMots(api.name)
  for(let tour=0;tour<8;tour++){
    const r=api.schema.safeParse(props)
    if(r.success)return props
    let progres=false
    for(const issue of r.error.issues){
      const k=issue.path[0]
      if(issue.path.length!==1||typeof k!=='string')continue
      if(typeof props[k]==='number'&&(issue.code==='too_small'||issue.code==='too_big')){props[k]=Number(issue.code==='too_small'?issue.minimum:issue.maximum);progres=true;continue}
      if(k in props)continue
      if(issue.code==='invalid_enum_value')props[k]=issue.options[0]
      // Liste fermée absente : zod rend les valeurs permises sous la forme 'a' | 'b'.
      else if(issue.code==='invalid_type'&&/^'/.test(issue.expected))props[k]=issue.expected.split(' | ')[0].slice(1,-1)
      else if(issue.code==='invalid_type'&&issue.expected==='number')props[k]=2
      else if(issue.code==='invalid_type'&&issue.expected==='array')props[k]=[]
      else if(issue.code==='invalid_type'&&issue.expected==='string'||issue.code==='invalid_union')props[k]=texte(k)
      else continue
      progres=true
    }
    if(!progres)return
  }
}
export function Ajout({catalogue,apres,liste,parent,ajouter}:{catalogue:Catalog<any,any>,apres?:ElementUI,liste:ElementUI[],
  parent:(id:string)=>ElementUI|undefined,ajouter:(component:string,parent:string,position:number,proprietes:object)=>void}){
  const [ouvert,ouvrir]=useState(false)
  const [filtre,filtrer]=useState('')
  const zone=useRef<HTMLElement>(null)
  useCanal(m=>{if(m.type==='ajouter'){ouvrir(true);requestAnimationFrame(()=>zone.current?.scrollIntoView({block:'start',behavior:'smooth'}))}})
  const modeles=useMemo(()=>Array.from(catalogue.components.values()).flatMap((api:any)=>{
    const props=minimum(api)
    return props?[{api,props,nom:enMots(api.name)}]:[]
  }).sort((a,b)=>a.nom.localeCompare(b.nom,'fr')),[catalogue])
  const racine=liste.find(c=>c.id==='root')
  // Le premier conteneur, en remontant depuis l'élément choisi, qui accepte ce composant.
  function emplacement(nom:string,api:any){
    const accepte=(p:ElementUI)=>!!p.enfants&&(!catalogue.components.get(p.component)?.allowedChildren||catalogue.components.get(p.component).allowedChildren.includes(nom))
      &&(!api.allowedParents||api.allowedParents.includes(p.component))
    if(!apres||apres.id==='root'){
      if(!racine||!accepte(racine))return
      // À la fin du contenu : avant le cadre de bas de page (les enfants que le catalogue réserve à la racine).
      const enf=racine.enfants!,cadre=(i:number)=>!!catalogue.components.get(liste.find(c=>c.id===enf[i])?.component??'')?.allowedParents
      let debut=0,fin=enf.length
      while(debut<enf.length&&cadre(debut))debut++
      while(fin>debut&&cadre(fin-1))fin--
      return {parent:racine,position:api.allowedParents?enf.length:fin,repere:undefined}
    }
    for(let x:ElementUI|undefined=apres,p=parent(apres.id);x&&p;x=p,p=parent(p.id))
      if(accepte(p))return {parent:p,position:p.enfants!.indexOf(x.id)+1,repere:x}
  }
  const ou=apres&&apres.id!=='root'?'en dessous':'à la fin de la page'
  const visibles=modeles.flatMap(m=>{
    const e=emplacement(m.api.name,m.api)
    return e&&(!filtre||(m.nom+' '+(m.api.schema.description??'')).toLowerCase().includes(filtre.toLowerCase()))?[{...m,e}]:[]
  })
  return <section className="ajout" ref={zone}>
    <button className="ajouter" aria-expanded={ouvert} onClick={()=>ouvrir(!ouvert)}><Icone nom="Plus"/>Ajouter un élément {ou}</button>
    {ouvert&&<>
      <input type="search" aria-label="Chercher un composant" placeholder="Chercher un composant" value={filtre} onChange={e=>filtrer(e.target.value)} autoFocus/>
      <ul className="modeles">{visibles.map(({api,props,nom,e})=><li key={api.name}>
        <button title={api.schema.description} onClick={()=>{ajouter(api.name,e.parent.id,e.position,props);ouvrir(false);filtrer('')}}>
          <b>{nom}</b>{e.repere&&e.repere.id!==apres?.id&&<small>Après le bloc : {intitule(e.repere)}</small>}
          {api.schema.description&&<small>{api.schema.description}</small>}</button>
      </li>)}</ul>
      {!visibles.length&&<p className="astuce">Aucun composant ne correspond.</p>}
    </>}
  </section>
}
