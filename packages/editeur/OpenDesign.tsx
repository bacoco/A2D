import {useState} from 'react'
import {appeler} from '../rendu/direct'

type Valeur={id:string,aspect:'light'|'dark',nom:string,role:string,valeur:string,actuel?:string,guide?:string,typographie:boolean}
export type AnalyseOpenDesign={jeton:string,selection:string[],opendesign:{nom:string,lignes:Valeur[],ignores:{aspect:string,nom:string,valeur:string}[],guide:string,sombre:boolean}}
type Apercu={validation:string,images:string[],corrections:{aspect:string,role:string,avant:string,apres:string,raison:string}[]}
export function OpenDesign({surfaceId,initial,appliquer}:{surfaceId:string,initial?:AnalyseOpenDesign,appliquer:(etat:any)=>void}){
  const [analyse,recevoir]=useState(initial)
  const [choix,choisir]=useState(initial?.selection??[])
  const [apercu,montrer]=useState<Apercu>()
  const [attente,patienter]=useState('')
  const [message,dire]=useState('')
  async function agir(nom:string,f:()=>Promise<void>){
    patienter(nom);dire('')
    try{await f()}catch(e){dire(e instanceof Error?e.message:String(e))}finally{patienter('')}
  }
  function charger(r:AnalyseOpenDesign){recevoir(r);choisir(r.selection);montrer(undefined)}
  async function importer(fichiers:FileList){
    const sources:Record<string,string>={}
    for(const f of Array.from(fichiers)){
      const nom={'manifest.json':'manifest','tokens.css':'css','DESIGN.md':'design'}[f.name]
      if(!nom)throw Error('Choisissez manifest.json, tokens.css et DESIGN.md.')
      if(f.size>96000)throw Error('Fichier trop volumineux.')
      sources[nom]=await f.text()
    }
    if(!sources.design)throw Error('Le fichier DESIGN.md est nécessaire.')
    charger(await appeler('importer_opendesign',sources))
  }
  const charte=analyse?.opendesign
  return <section className="charte-opendesign" aria-label="Charte OpenDesign">
    <fieldset disabled={!!attente}>
      <label>Sélectionner les fichiers OpenDesign<input type="file" accept=".json,.css,.md" multiple onChange={e=>{if(e.target.files?.length)void agir('Lecture du paquet…',()=>importer(e.target.files!))}}/></label>
      <small>manifest.json, tokens.css et DESIGN.md. Le guide peut être consulté seul.</small>
      {charte&&analyse&&<>
        <h3>{charte.nom}</h3>
        <p>Choisissez les valeurs à appliquer. Les réglages de police et de géométrie restent en place tant que vous ne sélectionnez pas leur remplacement.</p>
        {charte.lignes.length===0&&<p>Le guide est consultable. Aucune valeur CSS compatible à appliquer.</p>}
        <div className="charte-correspondances">{charte.lignes.map(l=><label key={l.id}>
          <input type="checkbox" checked={choix.includes(l.id)} onChange={e=>{choisir(c=>e.target.checked?[...c,l.id]:c.filter(id=>id!==l.id));montrer(undefined)}}/>
          <span>{l.aspect==='dark'?'Sombre':'Clair'} · {l.role}<small>--{l.nom} · {l.actuel??'Catalogue / hérité'} → {l.valeur}</small>{l.guide&&<small>Valeur différente dans DESIGN.md : {l.guide}</small>}</span>
        </label>)}</div>
        {!charte.sombre&&<p>Le paquet ne propose aucun jeton sombre. Le rendu sombre existant est conservé.</p>}
        <details><summary>Valeurs ignorées ({charte.ignores.length})</summary>{charte.ignores.map((v,i)=><p key={i}>{v.aspect} · --{v.nom}: {v.valeur}</p>)}</details>
        <details><summary>Consulter DESIGN.md</summary><pre>{charte.guide}</pre></details>
        <button disabled={!choix.length} onClick={()=>void agir('Comparaison de la page…',async()=>montrer(await appeler('previsualiser_opendesign',{jeton:analyse.jeton,choix,surfaceId})))}>Comparer sur la page active</button>
        <button onClick={()=>void agir('Actualisation des correspondances…',async()=>charger(await appeler('rafraichir_opendesign',{jeton:analyse.jeton,choix})))}>Actualiser les valeurs</button>
        {apercu&&<>
          {apercu.corrections.map(c=><p key={c.aspect+'/'+c.role}>{c.aspect==='dark'?'Sombre':'Clair'} · {c.role} : {c.avant} → {c.apres} ({c.raison})</p>)}
          <div className="charte-comparaisons">{apercu.images.map((image,i)=><figure key={i}><figcaption>{['Avant · clair','Après · clair','Avant · sombre','Après · sombre'][i]}</figcaption><img alt={['Avant · clair','Après · clair','Avant · sombre','Après · sombre'][i]} src={'data:image/png;base64,'+image}/></figure>)}</div>
          <button className="valider" onClick={()=>void agir('Enregistrement…',async()=>{appliquer(await appeler('appliquer_charte',{validation:apercu.validation}));recevoir(undefined);montrer(undefined)})}>Appliquer à tout le projet</button>
        </>}
      </>}
    </fieldset>
    {(message||attente)&&<p role={message?'alert':'status'}>{message||attente}</p>}
  </section>
}
