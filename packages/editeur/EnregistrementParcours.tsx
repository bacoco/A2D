import {usePilotageParcours} from './pilotage-parcours'
import {useEffect,useRef,useState} from 'react'
import type {Projet} from './projet'
import {ouvrirCapture,type CaptureParcours} from './parcours-capture'
import {exporterGuide,legendeParcours,telechargerParcours,type EtapeParcours,type GuideParcours,type RepereParcours} from './parcours-export'
import './parcours.css'

type Action=EtapeParcours['action']
export type Enregistreur=(repere:RepereParcours,action:Action,cible:Element)=>{image:Promise<void>,confirmer:(arrivee?:{id:string,nom:string})=>void}|undefined
export function useParcours(etat:Projet['etat']){
  const [mode,changer]=useState<'repos'|'initialisation'|'prise'|'pause'|'relecture'>('repos')
  const [guide,modifier]=useState<GuideParcours>()
  const [message,dire]=useState('')
  const capture=useRef<CaptureParcours>(undefined)
  const compteur=useRef(0)
  const actif=useRef(false)
  const vivant=useRef(true)
  const generation=useRef(0)
  const fermer=()=>{capture.current?.fermer();capture.current=undefined}
  useEffect(()=>{vivant.current=true;return ()=>{vivant.current=false;generation.current++;fermer()}},[])
  function finir(){actif.current=false;generation.current++;fermer();changer('relecture')}
  useEffect(()=>{
    if(guide&&((etat.espace??'')!==guide.projet||etat.session!==guide.session)&&['prise','pause','initialisation'].includes(mode)){
      finir();dire('Le projet a changé. Le parcours précédent est conservé.')
    }else if(etat.mode!=='Utiliser'&&mode==='prise'){actif.current=false;changer('pause')}
  },[etat.espace,etat.session,etat.mode,mode,guide?.projet,guide?.session])
  async function commencer(illustrer:boolean){
    const rang=++generation.current
    actif.current=false;dire('');changer('initialisation')
    modifier({format:'shape-parcours/v1',projet:etat.espace??'',session:etat.session,titre:'Parcours — '+(etat.pages.find(p=>p.id===etat.active)?.nom??etat.active),date:new Date().toISOString(),etapes:[]})
    if(illustrer){
      try{
        const c=await ouvrirCapture(()=>{if(rang===generation.current){fermer();dire('Capture d’onglet interrompue. Le parcours continue sans images.')}})
        if(!vivant.current||rang!==generation.current){c.fermer();return}
        capture.current=c
      }catch(e){if(vivant.current&&rang===generation.current)dire(`${e instanceof Error?e.message:e} Les étapes restent enregistrées.`)}
    }
    if(vivant.current&&rang===generation.current){actif.current=true;changer('prise')}
  }
  const enregistrer:Enregistreur=(repere,action,cible)=>{
    if(!actif.current)return
    const id=++compteur.current
    const etape:EtapeParcours={...repere,action,id,legende:'',attente:action==='navigation'}
    etape.legende=legendeParcours(etape)
    modifier(g=>g&&({...g,etapes:[...g.etapes,etape]}))
    const image=(capture.current?.prendre(cible)??Promise.resolve(undefined)).then(capture=>{
      modifier(g=>g&&({...g,etapes:g.etapes.map(e=>e.id===id?{...e,image:capture}:e)}))
    }).catch(()=>dire('Une capture est indisponible. L’étape est conservée.'))
    return {image,confirmer:arrivee=>{
      modifier(g=>g&&({...g,etapes:g.etapes.map(e=>{
        if(e.id!==id)return e
        const suite={...e,attente:false,destination:arrivee?.id,nomDestination:arrivee?.nom}
        suite.legende=legendeParcours(suite)
        return suite
      })}))
    }}
  }
  const modifierEtape=(id:number,delta:Partial<EtapeParcours>)=>modifier(g=>g&&({...g,etapes:g.etapes.map(e=>e.id===id?{...e,...delta}:e)}))
  const distant=useRef(false)
  const fermerGuide=()=>{distant.current=false;modifier(undefined);changer('repos');dire('')}
  const suspendre=(pause:boolean)=>{actif.current=!pause;changer(pause?'pause':'prise')}
  function telecharger(format:'html'|'json'){
    if(!guide||!guide.etapes.length||guide.etapes.some(e=>e.attente))throw Error('Parcours vide ou navigation en cours.')
    if(format==='html')telechargerParcours('parcours-shape.html',exporterGuide(guide),'text/html;charset=utf-8')
    else telechargerParcours('parcours-shape.json',JSON.stringify(guide,null,2),'application/json')
  }
  usePilotageParcours(({action,etape,texte,debut=0})=>{
    if(action==='commencer'){
      if(mode!=='repos'||etat.mode!=='Utiliser'||!etat.pages.length)throw Error('Ouvrez une maquette en mode Utiliser sans autre prise en cours.')
      distant.current=true
      void commencer(false)
      return {mode:'prise'}
    }
    if(!distant.current||!guide){
      if(action==='lire')return {mode,local:!!guide}
      throw Error('Commencez un parcours avec MCP. Les prises locales restent privées.')
    }
    if(action==='lire')return {mode,titre:guide.titre,total:guide.etapes.length,etapes:guide.etapes.slice(debut,debut+20)}
    if(action==='terminer'&&(mode==='prise'||mode==='pause')){finir();return {mode:'relecture'}}
    if(action==='pause'&&mode==='prise'){suspendre(true);return {mode:'pause'}}
    if(action==='reprendre'&&mode==='pause'&&etat.mode==='Utiliser'){suspendre(false);return {mode:'prise'}}
    if(mode!=='relecture')throw Error('Action indisponible dans cet état.')
    if(action==='fermer'){fermerGuide();return {mode:'repos'}}
    if(action==='exporter_html'||action==='exporter_json')telecharger(action==='exporter_html'?'html':'json')
    else if(action==='renommer'&&texte)modifier({...guide,titre:texte})
    else if(etape&&guide.etapes.some(e=>e.id===etape)){
      if(action==='legender'&&texte)modifierEtape(etape,{legende:texte})
      else if(action==='retirer')modifier({...guide,etapes:guide.etapes.filter(e=>e.id!==etape)})
      else throw Error('Action ou texte manquant.')
    }else throw Error('Vérifiez le texte et l’identifiant d’étape.')
    return {action}
  })
  const nombre=guide?.etapes.length??0
  const compteurEtapes=nombre===1?'1 étape':nombre+' étapes'
  const commandes=mode==='repos'?etat.mode==='Utiliser'&&etat.pages.length>0&&<div className="parcours-commandes"><details><summary>Enregistrer un parcours</summary><button onClick={()=>void commencer(true)}>Avec captures de l’onglet</button><button onClick={()=>void commencer(false)}>Étapes seules</button></details></div>:
    <div className="parcours-commandes" aria-label="Enregistrement du parcours">
      {mode==='initialisation'?<><span role="status">Sélectionnez l’onglet Maquette…</span><button onClick={finir}>Annuler</button></>:mode==='relecture'&&guide?<>
        <details open><summary>Guide du parcours · {compteurEtapes}</summary>
          <label>Nom du guide<input value={guide.titre} onChange={e=>modifier(g=>g&&({...g,titre:e.target.value}))}/></label>
          <p>Les champs sont masqués dans les captures. Une donnée affichée ailleurs peut rester visible. Relisez les images et retirez toute capture privée avant partage.</p>
          <button disabled={!guide.etapes.length||guide.etapes.some(e=>e.attente)} onClick={()=>telecharger('html')}>Exporter HTML</button>
          <button disabled={!guide.etapes.length||guide.etapes.some(e=>e.attente)} onClick={()=>telecharger('json')}>Exporter JSON</button>
          <ol>{guide.etapes.map((e,i)=><li key={e.id}>
            <label>Étape {i+1}<textarea aria-label={"Étape "+(i+1)} value={e.legende} onChange={ev=>modifierEtape(e.id,{legende:ev.target.value})}/></label>
            <small>{e.page}/{e.composant} · v{e.version??'?'}{e.destination?' → '+e.destination:e.action==='navigation'?' · arrivée non confirmée':''}</small>
            {e.image&&<><img src={e.image} alt={'Capture de l’étape '+(i+1)}/><button onClick={()=>modifierEtape(e.id,{image:undefined})}>Retirer la capture</button></>}
            <button onClick={()=>modifier(g=>g&&({...g,etapes:g.etapes.filter(s=>s.id!==e.id)}))}>Retirer l’étape</button>
          </li>)}</ol>
          <button onClick={fermerGuide}>Fermer le guide</button>
        </details>
      </>:<><span role="status">{mode==='prise'?'Enregistrement':'En pause'} · {compteurEtapes}</span>
        <button disabled={etat.mode!=='Utiliser'} onClick={()=>suspendre(mode==='prise')}>{mode==='pause'?'Reprendre':'Pause'}</button><button onClick={finir}>Terminer</button></>}
      {message&&<p role="status">{message}</p>}
    </div>
  return {commandes,enregistrer}
}
