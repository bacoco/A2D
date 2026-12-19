import {useComparaison,montrer} from './comparaison'
import {useRef,useState} from 'react'
import {appeler} from '../rendu/direct'
import {diffuser} from './canal'
import {effacerEsquisse} from './esquisse.mjs'
import {Icone} from './Icone'
import {nouvelleEsquisse} from './Pages'
import type {Projet} from './projet'

type Props={projets:boolean,projet:Projet,esquisse:boolean,dessin:boolean,prise:boolean,occupe:boolean,
  variantes?:()=>void,commencer:(id:string)=>void,reprendre:()=>void,arreter:()=>void}

export function CommandesEsquisse({projets,projet,esquisse,dessin,prise,occupe,variantes,commencer,reprendre,arreter}:Props){
  const {active}=projet.etat
  const comparaison=useComparaison(active)
  const modal=useRef<HTMLDialogElement>(null)
  const contexte=useRef<Parameters<typeof effacerEsquisse>[1]>(undefined)
  const [envoi,patienter]=useState(false)
  const bloque=envoi||occupe
  const [nouvelle,choisir]=useState(false)
  async function agir(action:()=>Promise<void>){
    if(bloque)return
    patienter(true)
    projet.dire('')
    try{await action()}catch(e){
      projet.dire(String(e).includes('Contexte périmé')?'Le dessin a changé. Rien n’a été effacé. Vérifiez les traits puis réessayez.':String(e))
    }finally{patienter(false)}
  }
  const creer=()=>nouvelleEsquisse(projet,'',commencer)
  async function confirmer(creerPage:boolean){
    if(creerPage&&!prise)return creer()
    choisir(creerPage)
    if(!creerPage)contexte.current=await appeler('lire_contexte',{surfaceId:active})
    modal.current?.showModal()
  }
  async function valider(){
    modal.current?.close()
    if(nouvelle){
      arreter()
      return creer()
    }
    if(!contexte.current)return
    await effacerEsquisse(active,contexte.current,appeler)
    arreter()
    diffuser({type:'effacement',page:active})
    reprendre()
  }
  return <div className="commandes-esquisse">
    {!projets&&esquisse&&!dessin&&<button disabled={bloque} onClick={reprendre}>Reprendre le dessin</button>}
    {esquisse&&dessin&&<button disabled={bloque} onClick={()=>void agir(()=>confirmer(false))}>Réinitialiser l’esquisse</button>}
    {projets?<button disabled={bloque} onClick={()=>diffuser({type:'nouveau-projet'})}><Icone nom="Plus"/>Nouveau projet</button>:
    <button disabled={bloque} title="Conserver cette page et dessiner sur une nouvelle page"
      onClick={()=>void agir(()=>confirmer(true))}><Icone nom="Plus"/>Nouvelle esquisse</button>}
    {variantes&&!esquisse&&<button disabled={bloque} onClick={comparaison?()=>montrer(active,''):variantes}><Icone nom="Structure"/>{comparaison?'Fermer la comparaison':'Proposer 3 variantes'}</button>}
    <dialog ref={modal} aria-labelledby="titre-effacer">
      <strong id="titre-effacer">{nouvelle?'Commencer une nouvelle esquisse ?':'Réinitialiser l’esquisse ?'}</strong>
      <p>{nouvelle?'Le dessin actuel sera conservé dans Pages.':'Les traits de cette version et leurs commentaires seront effacés. Les autres pages seront conservées.'}
        {prise&&' La prise de son en cours sera abandonnée.'}</p>
      <div>
        <button onClick={()=>modal.current?.close()}>Annuler</button>
        <button disabled={bloque} onClick={()=>void agir(valider)}>{nouvelle?'Créer la page':'Effacer les traits'}</button>
      </div>
    </dialog>
  </div>
}
