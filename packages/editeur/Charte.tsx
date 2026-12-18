import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {appeler} from '../rendu/direct'
import polices from '../themes/polices.json'
import './charte.css'
import {OpenDesign,type AnalyseOpenDesign} from './OpenDesign'

type Profil={accroche:string,bouton:string,disposition:string,nom:string,police:string,corps:number,titre:number,espace:number,rayon:number,ombre:boolean,
  action:string,texte:string,secondaire:string,fond:string,bordure:string,direction:string,invariants:string,composition:string}
type Analyse={mode?:string,jeton:string,profil:Profil,css?:Record<string,string>,mesures:{couleurs:string[],largeur:number,hauteur:number}[],analyse:boolean,duree:number}
type Etat={active?:string,revision:string,versions:{id:string,nom:string,date:number,mode:string}[]}
export type Import={adresse?:string,fichiers?:string[],maquette?:boolean}

function data(f:File){
  return new Promise<string>((ok,non)=>{
    if(f.size>5*1024*1024)return non(Error('Chaque fichier doit peser au plus 5 Mo.'))
    const lecteur=new FileReader()
    lecteur.onload=()=>ok(String(lecteur.result))
    lecteur.onerror=()=>non(Error('Lecture impossible. Sélectionnez à nouveau le fichier.'))
    lecteur.readAsDataURL(f)
  })
}

function Planche({png,nom}:{png:string,nom:string}){
  const [zoom,agrandir]=useState(false)
  return <section><button aria-expanded={zoom} onClick={()=>agrandir(!zoom)}>{nom} · {zoom?'Réduire':'Agrandir'}</button>
    <div className="charte-image" tabIndex={zoom?0:undefined}>
      <img alt={nom} src={'data:image/png;base64,'+png} style={{width:zoom?'1060px':'100%'}}/>
    </div></section>
}

export function Charte({source,surfaceId,fermer,nomCatalogue}:{source:Import,surfaceId:string,fermer:()=>void,nomCatalogue:string}){
  const modal=useRef<HTMLDialogElement>(null)
  const [etat,lire]=useState<Etat>()
  const [erreur,dire]=useState('')
  const [attente,patienter]=useState('')
  const [origine,choisir]=useState(source.adresse?'site':source.maquette?'page':'fichiers')
  const [url,saisir]=useState(source.adresse??'')
  const [fichiers,charger]=useState<string[]>(source.fichiers??[])
  const [resultat,recevoir]=useState<Analyse>()
  const [openDesign,chargerOpenDesign]=useState<AnalyseOpenDesign>()
  const [profil,editer]=useState<Profil>()
  const [mode,cadre]=useState('libre')
  const [apercu,montrer]=useState<{validation:string,images:string[]}>()
  const [succes,annoncer]=useState('')
  const [version,selectionner]=useState('')
  useEffect(()=>{
    modal.current?.showModal()
    appeler('lire_charte',{}).then(lire).catch(e=>dire(e.message))
  },[])
  useEffect(()=>{modal.current?.scrollTo(0,0)},[!!profil,!!apercu,succes])
  const actif=etat?.versions.find(v=>v.id===etat.active)
  async function agir(nom:string,action:()=>Promise<void>){
    if(attente)return
    patienter(nom);dire('');annoncer('')
    try{await action()}catch(e){dire((e as Error).message)}finally{patienter('')}
  }
  async function extraire(version?:string){
    const args=version?{version}:origine==='site'?{adresse:url.trim()}:origine==='page'?{surfaceId}:{fichiers}
    const r=await appeler('extraire_charte',args,'/llm')
    if(r.opendesign){chargerOpenDesign(r);choisir('opendesign');return}
    recevoir(r);editer(r.profil);cadre('libre');montrer(undefined)
  }
  async function restaurer(version?:string){
    lire(await appeler('restaurer_charte',{revision:etat?.revision,version}))
    selectionner('');annoncer('Le thème du projet a été restauré.')
  }
  const pret=origine==='site'?!!url.trim():origine==='page'||!!fichiers.length
  const modifier=(delta:Partial<Profil>)=>{editer({...profil!,...delta});montrer(undefined)}
  const couleurs={fond:'Fond',texte:'Écriture',action:'Action',secondaire:'Surface',bordure:'Bordure'} as const
  const mesures={corps:['Corps',12,24],titre:['Grand titre',24,72],espace:['Espacement',8,48],rayon:['Arrondi',0,40]} as const
  const consignes={direction:'Direction visuelle',invariants:'Éléments à préserver',composition:'Composition'} as const
  return createPortal(<dialog className="charte" ref={modal} aria-labelledby="titre-charte" onCancel={e=>{e.preventDefault();fermer()}}>
    <header><h2 id="titre-charte">{apercu?'Vérifier les planches':profil?'Ajuster la charte':'Importer un design'}</h2>
      <button onClick={fermer} aria-label="Fermer">×</button></header>
    <fieldset disabled={!!attente}>
      {succes&&<p role="status">{succes}</p>}
      {!profil&&<>
        {actif&&<aside><span><strong>{actif.nom}</strong> · charte active</span>
          <button onClick={()=>void agir('Lecture de la charte…',async()=>{
            const a=await appeler('editer_charte',{version:actif.id})
            if(a.opendesign){chargerOpenDesign(a);choisir('opendesign');return}
            recevoir(a);editer(a.profil);cadre(a.mode)
          })}>Modifier cette charte</button>
          <button onClick={()=>void agir('Restauration…',()=>restaurer())}>Annuler l’import</button></aside>}
        <p>Choisissez une source pour créer la charte du projet. Aucune page ne change pendant l’analyse.</p>
        <div className="charte-sources">{[['fichiers','Images ou PDF'],['site','Site web'],['page','Maquette'],['opendesign','OpenDesign']].map(([v,n])=>
          <button key={v} aria-pressed={origine===v} onClick={()=>{choisir(v);dire('')}}>{n}</button>)}</div>
        {origine==='opendesign'?<OpenDesign key={openDesign?.jeton??'nouveau'} initial={openDesign} surfaceId={surfaceId} appliquer={e=>{lire(e);chargerOpenDesign(undefined);annoncer('Charte OpenDesign appliquée.')}}/>:origine==='fichiers'?<>
          <label className="charte-fichier">Sélectionner des fichiers<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple
            onChange={e=>{
              const liste=Array.from(e.target.files??[])
              charger([])
              void agir('Lecture des fichiers…',async()=>{
                if(liste.length>4||liste.some(f=>f.type==='application/pdf')&&liste.length>1)throw Error('Choisissez quatre images au plus ou un seul PDF.')
                charger(await Promise.all(liste.map(data)))
              })
            }}/></label>
          <small>1 à 4 images, ou les quatre premières pages d’un PDF. 5 Mo maximum par fichier.</small>
          <div className="charte-vignettes">{fichiers.map((f,i)=>f.startsWith('data:image')?<img key={i} alt={'Source '+(i+1)} src={f}/>:<span key={i}>PDF sélectionné</span>)}</div>
        </>:origine==='site'?<>
          <label>Adresse HTTPS publique<input type="url" placeholder="https://…" value={url} onChange={e=>saisir(e.target.value)}/></label>
          <small>Lecture sans connexion ni scripts. Si le site est dynamique, importez une capture.</small>
        </>:<aside>La page ouverte sera capturée sans les commandes de Shape.</aside>}
        {origine!=='opendesign'&&<><small>Les visuels sont envoyés au modèle de vision configuré. Seules les références validées sont enregistrées avec le projet.</small>
        <button className="valider" disabled={!pret} onClick={()=>void agir('Mesure et analyse visuelle…',()=>extraire())}>Analyser le design</button></>}
        {!!etat?.versions.length&&<details><summary>Historique des chartes ({etat.versions.length})</summary>
          <label>Version<select value={version} onChange={e=>selectionner(e.target.value)}><option value="">Choisir une version</option>
            {etat.versions.map(v=><option key={v.id} value={v.id}>{v.nom} · {new Date(v.date).toLocaleString('fr-FR')}</option>)}</select></label>
          <button disabled={!version} onClick={()=>void agir('Analyse des sources…',()=>extraire(version))}>Réanalyser les sources</button>
          <button disabled={!version} onClick={()=>void agir('Restauration…',()=>restaurer(version))}>Restaurer cette version</button></details>}
      </>}
      {profil&&resultat&&!apercu&&<>
        {resultat.mode?<small>Réglages enregistrés · aucune nouvelle analyse</small>:<small>{resultat.mesures.length} {resultat.mesures.length===1?'source':'sources'} · {(resultat.duree/1000).toFixed(1)} s · {resultat.analyse?'Interprétation par le modèle de vision':'Vision indisponible, estimation locale à vérifier'}</small>}
        <details><summary>Valeurs mesurées</summary>
          {resultat.mesures.map((m,i)=><p key={i}>{m.largeur} × {m.hauteur} px · {m.couleurs.join(' ')}</p>)}
          {Object.entries(resultat.css??{}).map(([k,v])=><p key={k}>{k} · {v}</p>)}
          <small>Les autres valeurs sont estimées. Une police absente est remplacée par une police disponible.</small></details>
        <label>Nom de la charte<input value={profil.nom} maxLength={60} onChange={e=>modifier({nom:e.target.value})}/></label>
        <label>Cadre à appliquer<select value={mode} onChange={e=>cadre(e.target.value)}>
          <option value="libre">Personnalisation libre</option><option value="personnalise">{nomCatalogue} personnalisé · couleurs</option></select></label>
        <div className="charte-tons">{(Object.keys(couleurs) as (keyof typeof couleurs)[]).map(k=><label key={k}>{couleurs[k]}
          <input type="color" value={profil[k]} onChange={e=>modifier({[k]:e.target.value})}/><small>{profil[k]}</small></label>)}</div>
        {mode==='libre'&&<>
          <label>Police<select value={profil.police} onChange={e=>modifier({police:e.target.value})}>{polices.google.map(v=><option key={v.nom}>{v.nom}</option>)}</select></label>
          <div className="charte-valeurs">{(Object.keys(mesures) as (keyof typeof mesures)[]).map(k=><label key={k}>{mesures[k][0]} (px)
            <input type="number" min={mesures[k][1]} max={mesures[k][2]} value={profil[k]} onChange={e=>modifier({[k]:Number(e.target.value)})}/></label>)}</div>
          <label><input type="checkbox" checked={profil.ombre} onChange={e=>modifier({ombre:e.target.checked})}/> Ombre des blocs</label>
        </>}
        <details><summary>Exemple de page</summary>
          <label>Accroche<input value={profil.accroche} maxLength={64} onChange={e=>modifier({accroche:e.target.value})}/></label>
          <label>Action principale<input value={profil.bouton} maxLength={40} onChange={e=>modifier({bouton:e.target.value})}/></label>
          <label>Disposition de l’exemple<select value={profil.disposition} onChange={e=>modifier({disposition:e.target.value})}>
            <option value="lecture">Lecture continue</option><option value="partage">Contenu à gauche</option>
            <option value="inverse">Contenu à droite</option><option value="equilibre">Colonnes équilibrées</option></select></label>
        </details>
        {(Object.keys(consignes) as (keyof typeof consignes)[]).map(k=><label key={k}>{consignes[k]}<textarea rows={3} maxLength={900} value={profil[k]} onChange={e=>modifier({[k]:e.target.value})}/></label>)}
        <button className="valider" onClick={()=>void agir('Création des deux planches…',async()=>montrer(await appeler('previsualiser_charte',{jeton:resultat.jeton,profil,mode})))}>Voir les deux planches</button>
        <button onClick={()=>{editer(undefined);dire('')}}>Changer la source</button>
      </>}
      {apercu&&<>
        <p>Ces deux références accompagneront les générations du projet. Les contenus de démonstration restent sur les planches.</p>
        {apercu.images.map((png,i)=><Planche key={i} png={png} nom={i?'Exemple de page':'Composants'}/>)}
        <aside>La validation applique le mode clair à toutes les pages. Les réglages sombres existants et les exceptions locales sont conservés. Vous pourrez annuler cet import.</aside>
        <button className="valider" onClick={()=>void agir('Enregistrement…',async()=>{
          lire(await appeler('appliquer_charte',{validation:apercu.validation}))
          editer(undefined);montrer(undefined);annoncer('Charte appliquée à toutes les pages.')
        })}>Appliquer à tout le projet</button>
        <button onClick={()=>{montrer(undefined);dire('')}}>Modifier la charte</button>
      </>}
    </fieldset>
    {(erreur||attente)&&<footer role={erreur?'alert':'status'}>{erreur||attente}</footer>}
  </dialog>,document.body)
}
