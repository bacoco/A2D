import {useEffect,useState} from 'react'
import {appeler} from '../rendu/direct'
import {useTheme,type Variables} from '../themes/suivre'
import palettes from '../themes/palettes.json'
// @ts-expect-error culori est livré sans déclarations TypeScript.
import {formatHex,wcagContrast} from 'culori'

import noms from '../themes/noms.json'
const libelles={primary:'Action principale','primary-foreground':'Libellé du bouton',background:'Fond de page',foreground:'Corps de texte',secondary:'Fond secondaire',accent:'Accent',border:'Bordure',destructive:'Erreur',card:'Fond des cartes'}
export type PaletteModele={nom:string,police:string,light:Variables,dark:Variables,gabarits?:{cle:string,nom:string,description?:string}[]}
export function Style({surfaceId,cible,modele}:{surfaceId:string,cible?:string,modele:PaletteModele}){
  const t=useTheme()
  const [portee,viser]=useState('projet')
  const [filtre,filtrer]=useState('')
  const [css,saisir]=useState('')
  const [erreur,dire]=useState('')
  const [occupe,attendre]=useState(false)
  const [media,changer]=useState(matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(()=>{
    const m=matchMedia('(prefers-color-scheme: dark)')
    const maj=()=>changer(m.matches)
    m.addEventListener('change',maj)
    return ()=>m.removeEventListener('change',maj)
  },[])
  useEffect(()=>viser('projet'),[surfaceId,cible])
  if(!t)return <p role="status">Ouverture de la palette…</p>
  const id=portee==='objet'?cible:undefined
  const ref=portee==='projet'?{}:{surfaceId,id}
  const cle=portee==='projet'?'*':id?surfaceId+'/'+id:surfaceId
  const aspect=t.aspect??'light'
  const ton=aspect==='system'?media?'dark':'light':aspect
  const origine=ton==='dark'?modele.dark:modele.light
  const valeurs:Variables={...origine}
  for(const k of new Set(['*',...portee==='projet'?[]:[surfaceId,cle]])){
    const s=t.styles[k]
    if(s)Object.assign(valeurs,s.light,ton==='dark'?s.dark:{})
  }
  async function agir(args:object,nom='modifier_theme'){
    attendre(true);dire('')
    try{
      const r=await appeler(nom,{revision:t?.revision,...args})
      if(nom==='exporter_theme'){
        if(!r.css)throw Error('Choisissez une palette à exporter.')
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([r.css],{type:'text/css'}))
        a.download='theme.css';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
      }
      if(nom==='importer_theme')saisir('')
      if(nom==='restaurer_theme'&&r.mode==='officiel'){filtrer('');viser('projet')}
    }catch(e){dire(String(e).replace(/^Error: /,''))}
    finally{attendre(false)}
  }
  const modifier=(k:string,v:string)=>agir({...ref,[ton]:{[k]:v}})
  const contraste=Math.min(wcagContrast(valeurs.foreground,valeurs.background),wcagContrast(valeurs.primary,valeurs['primary-foreground']))
  return <section className="style-projet">
    <fieldset disabled={occupe}>
      <legend>Apparence</legend>
      <div className="segments">{Object.entries({light:'Clair',dark:'Sombre',system:'Auto'}).map(([k,n])=>
        <button key={k} aria-pressed={aspect===k} onClick={()=>agir({aspect:k})}>{n}</button>)}</div>
      <button className="origine" aria-label={'Rétablir le design '+modele.nom+' sur toutes les pages'}
        onClick={()=>agir({complet:true},'restaurer_theme')}>
        <span className="echantillon" aria-hidden="true">{[origine.primary,origine.background,origine.accent,origine.destructive].map((c,i)=><i key={i} style={{background:c}}/>)}</span>
        <span>{modele.nom} · Par défaut<small>Rétablir les couleurs et les styles de toutes les pages</small></span>
        <b aria-hidden="true">↺</b>
      </button>
      <label>Cadre du projet<select aria-label="Cadre du projet" value={t.gabarit?'gabarit:'+t.gabarit:t.mode} onChange={e=>{const v=e.target.value
          if(v.startsWith('gabarit:'))agir({gabarit:v.slice(8)},'appliquer_gabarit')
          else if(v==='officiel')agir({complet:true},'restaurer_theme')
          else agir({mode:v})}}>
        <option value="officiel">{modele.nom} d’origine</option><option value="personnalise">{modele.nom} personnalisé</option><option value="libre">Personnalisation libre</option>
        {modele.gabarits?.length?<optgroup label="Gabarits">{modele.gabarits.map(g=><option key={g.cle} value={'gabarit:'+g.cle} title={g.description}>{g.nom}</option>)}</optgroup>:null}
      </select></label>
      <label>Appliquer à<select value={portee} onChange={e=>viser(e.target.value)}>
        <option value="projet">Toutes les pages</option><option value="page">Cette page</option>{cible&&<option value="objet">Sélection · {cible}</option>}
      </select></label>
      <h3>Palettes tweakcn</h3>
      <input type="search" aria-label="Rechercher une palette" placeholder="Rechercher parmi les 42 palettes" value={filtre} onChange={e=>filtrer(e.target.value)}/>
      <div className="nuanciers">{Object.entries(palettes).filter(([k])=>noms[k as keyof typeof noms].toLowerCase().includes(filtre.toLowerCase())).map(([k,p])=>{
        const v:Variables={...p.light,...ton==='dark'?p.dark:{}}
        return <button key={k} aria-pressed={t.mode!=='officiel'&&Object.entries(v).every(([nom,val])=>valeurs[nom]===val)} onClick={()=>agir({...ref,palette:k})}>
          <span>{[v.primary,v.accent,v.secondary,v.background,v.foreground].map((c,i)=><i key={i} style={{background:c}}/>)}</span>{noms[k as keyof typeof noms]}</button>
      })}</div>
      {!Object.values(noms).some(n=>n.toLowerCase().includes(filtre.toLowerCase()))&&<p>Aucune palette tweakcn trouvée.</p>}
      {t.mode==='officiel'?<small>Choisir une palette active les couleurs personnalisées.</small>:<>
        <small>Personnalisation hors charte officielle</small>
        <h3>Couleurs · {ton==='dark'?'sombre':'clair'}</h3>
        {Object.entries(libelles).map(([k,n])=><label key={k} className="nuance">{n}<code>{formatHex(valeurs[k])}</code>
          <input type="color" aria-label={n} value={formatHex(valeurs[k])} onChange={e=>modifier(k,e.target.value)}/></label>)}
        <p className={contraste<4.5?'attention':''}>Contraste minimal du texte et du bouton · {contraste.toFixed(2)}:1{contraste<4.5?' · à renforcer':''}</p>
        {t.mode==='libre'&&<details><summary>Typographie et formes</summary>
          <label>Police<select value={valeurs['font-sans']??modele.police} onChange={e=>modifier('font-sans',e.target.value)}>
            {[...new Set([valeurs['font-sans']??modele.police,modele.police,'system-ui','Georgia','monospace'])].map(n=><option key={n}>{n}</option>)}</select></label>
          {Object.entries({radius:'Arrondis',spacing:'Espacement des encadrés','shadow-sm':'Ombre'}).map(([k,n])=><label key={k}>{n}<select value={valeurs[k]??''} onChange={e=>modifier(k,e.target.value)}>
            {[...new Set([valeurs[k]??'',...k==='shadow-sm'?['0 0 0 #00000000','0 2px 8px #00000022','0 8px 24px #00000033']:['0px','4px','8px','12px','16px']])].map(v=><option key={v} disabled={!v} value={v}>{v||'Par défaut'}</option>)}</select></label>)}
        </details>}
      </>}
      <details onToggle={e=>{if(e.currentTarget.open)e.currentTarget.scrollIntoView({block:"nearest"})}}><summary>Importer ou exporter le CSS</summary>
        <textarea aria-label="CSS tweakcn" placeholder="Collez :root et .dark depuis tweakcn" value={css} onChange={e=>saisir(e.target.value)}/>
        <button className="primaire" disabled={!css.trim()} onClick={()=>agir({...ref,css},'importer_theme')}>Importer</button>
        <button onClick={()=>agir({},'exporter_theme')}>Exporter theme.css</button>
      </details>
      {portee!=='projet'&&<button onClick={()=>agir(ref,'restaurer_theme')}>Retirer cette exception</button>}
    </fieldset>
    {erreur&&<p role="alert">{erreur}</p>}
  </section>
}
