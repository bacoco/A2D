import {commandeLien} from './liens'
import {demandeApercu} from './apercu.mjs'
import type {Import} from '../editeur/Charte'
import {comparer,demandeVariantes,lotActif} from '../editeur/comparaison'
import {adresse} from '../adresse'
import {tr,english} from '../editeur/langue'
import {maxReferences} from './piece.mjs'
import {exemple,ouvrirImage,source} from './Apercu'
import {useFil} from './fil'
import {directiveTheme} from '../themes/directive'
import {couple,demandePages} from '../editeur/projet'
import {Pieces,type Piece} from './Pieces'
import {Icone,Signature} from '../editeur/Icone'
import {appeler} from '../rendu/direct'
import {Fenetres} from '../editeur/Fenetres'
import {useState,useCallback,useEffect,useRef} from 'react'
import {Gestes} from '../editeur/Gestes'
import type {Catalog} from '@a2ui/web_core'
import '../editeur/atelier.css'
import {intitule} from '../editeur/Fiche'

export function Atelier({importer,versPlan=false,espace,nomModele,publier,page,preparer,repondre,envoyerDictee,controle,catalogue,compact=false,discussion=true,basculer,ouvrir,signalerAttente,bloque=false,vision=false,fichiers=false}: {importer?:(s:Import)=>void,versPlan?:boolean,espace?:string,nomModele?:string,publier?:(v:{piece?:string,reponse?:string})=>void,page?:string,repondre?:(s:string)=>Promise<void>,preparer?:(s:string)=>Promise<void>,envoyerDictee?:(s:string)=>Promise<boolean>,controle?:React.MutableRefObject<((action:string,texte?:string)=>void|Promise<void>)|undefined>,catalogue:Catalog<any,any>,compact?:boolean,discussion?:boolean,basculer?:()=>void,ouvrir?:()=>void,signalerAttente?:(directive:string)=>void,bloque?:boolean,vision?:boolean,fichiers?:boolean}){
  const params=new URLSearchParams(location.search)
  const seul=compact||params.has('chat')
  const [surfaceLocale,surface]=useState(params.get('surface')||'ecran')
  const surfaceId=page??surfaceLocale
  const filProjet=compact&&couple
  const {dialogue,contexte,ajouter,confirmer,brouillon,brouillonApercu,saisirBrouillon}=useFil(surfaceId,espace,filProjet)
  const journal=useRef<HTMLElement>(null)
  // Dans la télécommande, la saisie est la dernière bulle du fil : c'est alors le panneau entier qui défile.
  const panneau=useRef<HTMLElement>(null)
  const [cible,viser]=useState<string>()
  const [attente,patienter]=useState(false)
  const [saisieLocale,saisirLocalement]=useState('')
  const demande=filProjet?brouillon:saisieLocale
  const saisir=filProjet?saisirBrouillon:saisirLocalement
  const [image,illustrer]=useState(false)
  const [pieces,joindre]=useState<Piece[]>([])
  const jointes=pieces
  const piece=pieces.length>0
  const refs=pieces.filter(p=>p.url)
  function ajouterImages(lot:Piece[]){
    if(refs.length+lot.filter(p=>p.url).length>maxReferences)throw Error('4 images maximum par message.')
    let numero=refs.at(-1)?.numero??0
    joindre([...pieces,...lot.filter(p=>!p.planche||!pieces.some(x=>x.planche)).map(p=>p.planche?p:{...p,numero:++numero})])
    signaler('')
  }
  function miniature(p:Piece,statut:string){
    return <button key={p.numero??0} type="button" className="miniature" title={p.nom} disabled={!source(p)} onClick={()=>{if(!ouvrirImage(p))signaler('Autorisez les fenêtres pour agrandir cette image.')}}>
      {source(p)&&<img src={source(p)} alt=""/>}
      <span><strong>{p.numero?'Image '+p.numero:p.nom}</strong><small>{statut}{!source(p)&&' · Fichier à joindre de nouveau'}</small></span>
    </button>
  }
  const [lecture,lireFichier]=useState(false)
  const [erreur,signaler]=useState('')
  useEffect(()=>{
    publier?.({piece:pieces.map(p=>p.numero?'Image '+p.numero:p.nom).join(', ')||undefined,reponse:erreur||[...dialogue].reverse().find(m=>m.role==='assistant')?.content})
  },[publier,pieces,dialogue,erreur])
  const indisponible=attente||bloque||lecture
  const [etat,afficher]=useState('')
  const action=useCallback((m:any)=>afficher(m.action?'Action reçue · '+m.action.name:'Erreur de rendu'),[])
  const [repere,selectionner]=useState<{page:string,ids:string[],cibleApercu?:string,version:number,revision:number}>()
  const selection=repere?.page===surfaceId?repere.ids:[]
  const bouton=repere?.page===surfaceId?repere.cibleApercu:undefined
  // La pastille nomme les éléments comme l'arbre de la télécommande, pas par leur identifiant technique.
  const [noms,nommer]=useState<Record<string,string>>({})
  const cleSelection=selection.length?[repere?.version,...selection].join(','):''
  useEffect(()=>{
    if(!cleSelection)return
    let actif=true
    appeler('lire_surface',{surfaceId}).then(r=>{
      if(actif)nommer(Object.fromEntries(r.components.map((c:any)=>[c.id,c.id==='root'?tr('Toute la page','Whole page'):intitule(c)])))
    }).catch(()=>{})
    return ()=>{actif=false}
  },[cleSelection,surfaceId])
  useEffect(()=>{
    if(!compact)return
    let actif=true
    const lire=()=>appeler('lire_contexte',{surfaceId}).then(r=>{
      if(actif)selectionner({page:surfaceId,ids:r.selection.map((c:any)=>c.id),cibleApercu:r.cibleApercu,version:r.version,revision:r.revision})
    }).catch(()=>{})
    lire()
    const timer=setInterval(lire,900)
    return ()=>{actif=false;clearInterval(timer)}
  },[surfaceId,compact])
  // La croix vide la sélection partagée : le prochain envoi ne vise plus aucun élément.
  async function retirerSelection(){
    try{
      const c=await appeler('lire_contexte',{surfaceId})
      await appeler('enregistrer_contexte',{surfaceId,version:c.version,revision:c.revision,selection:[]})
      selectionner(undefined)
    }catch(e){afficher(String(e))}
  }
  async function reprendre(voix:boolean){
    try{
      const r=await appeler(voix?'lire_prise':'lire_contexte',{surfaceId})
      const texte=voix?r.transcription?.texte:[...Object.entries(r.remarques).map(([id,t])=>id+' · '+t),...r.dessins.flatMap((n:any,i:number)=>n.version===r.version?n.fil.map((t:string)=>(i+1)+' · '+n.cibles.map((c:any)=>c.id).join(', ')+' · '+t):[])].join('\n')
      if(!texte)throw Error()
      saisir(ancien=>[ancien,texte].filter(Boolean).join('\n'))
      afficher('')
    }catch{afficher(voix?'Aucune dictée disponible.':'Aucune remarque disponible.')}
  }
  if(controle)controle.current=(action,texte)=>{
    if(action==='variantes')return envoyer(undefined,undefined,'variantes')
    if(action==='envoyer_dictee')return envoyer(texte)
    if(action==='envoyer_esquisse'){
      const {page,nom,remarques,chronologie,cadre=[],autres=[],url}=JSON.parse(texte!)
      // Le fil montre la page et ce qui a été dit ou écrit pour chaque forme, jamais la consigne technique.
      const affiche=['Esquisse de « '+nom+' »',...(chronologie||remarques||'').split('\n').map((l:string)=>l.replace(/^Forme (\d+) : /,'$1 · ')).filter(Boolean)]
      return envoyer(['Construis la page « '+nom+' » d’après l’esquisse jointe (image 1), de haut en bas, avec les composants du catalogue. Chaque forme porte un numéro rouge.',
        autres.length&&'Elle fait partie du même site que les pages : '+autres.join(', ')+'. Garde leur ton et leur vocabulaire.',
        cadre.length&&'Le cadre commun du site est déjà sur la page : '+cadre.join(', ')+'. Ne le redéfinis pas : garde ces identifiants à leur place dans root.enfants (en-tête avant le contenu, pied après) et construis le contenu de l’esquisse entre eux.',
        chronologie&&'Pendant qu’il dessinait, l’utilisateur a décrit chaque forme à voix haute :\n'+chronologie,
        remarques&&'Remarques écrites par numéro de forme :\n'+remarques,
        'Sans description, un rectangle est un bloc, un trait une ligne de texte, un rectangle barré d’une croix une image.',
        'Si le rôle de la page ou d’une forme reste trop vague pour construire quelque chose d’utile, ne construis rien : pose une seule question courte.',
        'Sinon, lis d’abord decrire_composant pour chaque composant que tu utilises, puis fais un seul appel modifier_composants contenant root et tous les nouveaux composants. Rédige des textes adaptés au projet.'].filter(Boolean).join('\n'),{page,url,affiche})
    }
    if(indisponible)throw Error('Envoi en cours.')
    if(action==='saisir')saisir(texte??'')
    if(action==='envoyer'){
      if(!demande.trim())throw Error('Saisie vide.')
      void envoyer()
    }
    if(action==='joindre_image'){
      if(!fichiers||!vision||!texte)throw Error('Image indisponible.')
      ajouterImages([{nom:'Image jointe',url:texte}])
    }
    if(action==='joindre_planche'&&!vision)throw Error('Planche indisponible.')
    if(action==='joindre_planche')ajouterImages([exemple])
    if(action==='retirer_piece')joindre(texte?pieces.filter(p=>p.numero!==Number(texte)):[])
    if(action==='inserer_dictee'||action==='inserer_remarques')void reprendre(action==='inserer_dictee')
  }
  const enBas=useRef(true)
  const dernier=dialogue.at(-1)
  useEffect(()=>{
    if(discussion&&(!filProjet||enBas.current))for(const zone of [journal.current,panneau.current])if(zone)zone.scrollTop=zone.scrollHeight
  },[discussion,dialogue.length,dernier?.content,attente,filProjet])
  // Le panneau change de taille sans nouveau message (ligne d'état du micro, saisie qui grandit) : on garde alors la saisie en vue.
  const suivreBas=useCallback((zone:HTMLElement|null)=>{
    panneau.current=zone
    if(!zone)return
    const suivre=new ResizeObserver(()=>{if(enBas.current)zone.scrollTop=zone.scrollHeight})
    for(const e of [zone,...zone.children])suivre.observe(e)
    return ()=>suivre.disconnect()
  },[])
  async function envoyer(transcription?:string,esquisse?:{page:string,url:string,affiche:string[]},commande?:'variantes'|'apercu'){
    const variantes=commande==='variantes'
    // Une esquisse part avec sa propre image, vers la page créée pour elle : les pièces jointes en cours restent en place.
    const pieces=esquisse?[{nom:'Esquisse',numero:1,url:esquisse.url}]:jointes
    const piece=pieces.length>0,refs=pieces.filter(p=>p.url),surface=esquisse?.page??surfaceId
    const vocal=transcription!==undefined
    const message=variantes?'Propose trois variantes de cette page. '+demande:vocal?transcription.trim():demande
    if(!message.trim()||(vocal?attente||lecture:indisponible))return
    // Le texte vocal devient un message. Un brouillon saisi séparément reste en place.
    const vider=()=>{if(!vocal)saisir('')}
    signaler('')
    enBas.current=true
    // Après un refus ou une panne, Entrée sur la même saisie doit rester un aperçu.
    const apercu=commande==='apercu'||(!esquisse&&!variantes&&(demandeApercu(message)||!vocal&&filProjet&&brouillonApercu===true))
    if(apercu&&!filProjet){
      signaler(tr('Pour vérifier la retouche, ouvrez le chat de la télécommande en mode duo.','Use the remote chat in dual mode to preview this change.'))
      return
    }
    const lien=filProjet&&!apercu&&!piece&&!esquisse&&!variantes&&!versPlan&&commandeLien(message)
    if(lien){
      ajouter('user',message);vider();patienter(true)
      try{ajouter('assistant',await lien())}
      catch(e){ajouter('assistant',(e as Error).message)}
      finally{patienter(false)}
      return
    }
    if(!apercu&&importer&&!esquisse&&!variantes&&/(?:importe[rz]?|extrais|extraire|analyse[rz]?|reprends?|adopte[rz]?).{0,55}(?:design|charte|style|identité visuelle)/i.test(message)){
      const adresse=message.match(/https:\/\/[^\s]+/i)?.[0]
      importer(adresse?{adresse}:refs.length?{fichiers:refs.map(r=>r.url!)}:{maquette:/maquette|cette page/i.test(message)})
      if(!adresse&&refs.length)joindre([])
      ajouter('user',adresse?'Importer le design d’un site':message)
      ajouter('assistant','Vérifiez les deux planches avant d’appliquer la charte au projet.')
      vider()
      return
    }
    if(!apercu&&filProjet&&!esquisse&&!versPlan&&(variantes||demandeVariantes(message)||lotActif(surface))){
      const historique=contexte()
      ouvrir?.();patienter(true)
      try{
        const reponse=await comparer(surface,message,historique,refs.map(({numero,url})=>({numero:numero!,url:url!})))
        ajouter('user',message);ajouter('assistant',reponse)
        vider()
        if(demandeVariantes(message))joindre([])
      }catch(e){ajouter('assistant',(e as Error).message)}
      finally{patienter(false)}
      return
    }
    if(!apercu&&vocal&&envoyerDictee&&!piece&&await envoyerDictee(message))return
    if(!apercu&&repondre&&!piece){
      vider()
      await repondre(message)
      return
    }
    const historique=contexte()
    const index=ajouter('user',message,piece?pieces:undefined,esquisse?.affiche)
    if(preparer&&!piece&&!apercu&&(versPlan||demandePages(message)||directiveTheme(message,nomModele))){
      // Le message est déjà dans le fil : la saisie se vide aussi quand le plan échoue.
      vider()
      try{await preparer(message)}catch{}
      return
    }
    ouvrir?.()
    patienter(true)
    signalerAttente?.(message)
    // Le brouillon et le mode restent liés, y compris si la fenêtre est rechargée.
    if(apercu&&!vocal)saisirBrouillon(message,true)
    else vider()
    try{
      const contexteApercu=apercu&&bouton&&repere?{version:repere.version,revision:repere.revision,espace:espace??''}:undefined
      const cibleMessage=apercu&&bouton?bouton:cible
      const rep=await fetch(adresse('/conversation'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        demande:message,surfaceId:surface,cible:esquisse?undefined:cibleMessage,apercu,contexteApercu,
        image:esquisse?true:compact?pieces.some(p=>p.planche):image,references:refs.map(({numero,url})=>({numero,url})),historique})})
      if(!rep.ok)throw Error(rep.status===413?'Images trop volumineuses.':'Envoi impossible.')
      const {texte:messageRecu,proposition,avis,duree,vision,planche,controleVisuel,simulation,modele,modifie,version,imageAcceptee}=await rep.json()
      const texte=messageRecu+(avis?'\n'+(avis.total===undefined?avis.constat:'Avis IA · '+avis.total+' / '+avis.maximum)+' · '+Math.round(duree/1000)+' s':'')
      const details=[vision&&'Capture de la maquette',planche&&'Planche',controleVisuel&&'Capture après modification'].filter(Boolean).join(' · ')||'Sans image'
      if(apercu&&proposition&&!vocal)saisir(actuel=>actuel===message?'':actuel)
      if(piece){
        confirmer(index,imageAcceptee?tr('Reçue par le modèle','Received by model'):tr('Envoi non confirmé','Delivery unconfirmed'))
        // Une esquisse est une demande composée par l'atelier : elle ne revient jamais dans la saisie.
        if(!esquisse){
          if(imageAcceptee&&(!apercu||proposition))joindre([])
          else saisir(actuel=>actuel||message)
        }
      }
      ajouter('assistant',compact?texte:(simulation?'Simulation':modele)+' · '+(modifie?'Version '+version:'Aucun changement appliqué')+' · '+details+'\nRéponse du modèle ou du serveur · '+texte)
    }catch{
      if(piece)confirmer(index,'Envoi non confirmé')
      ajouter('assistant','Envoi impossible.')
      if(!esquisse&&!apercu)saisir(actuel=>actuel||message)
      signaler('Envoi impossible. Vérifiez la connexion et réessayez.')
    }
    finally{patienter(false);signalerAttente?.('')}
  }
  return <div className={seul?"atelier seule":"atelier"}>
    {seul&&discussion&&!compact&&<div>{!compact&&<Fenetres surface={surfaceId}/>}
      <div className="outils">
        <button disabled={attente} onClick={()=>reprendre(true)}>{tr('Insérer la dictée','Insert dictation')}</button>
        <button disabled={attente} onClick={()=>reprendre(false)}>{tr('Insérer les remarques','Insert notes')}</button>
        <output>{etat}</output>
      </div></div>}

    <aside className="conversation" ref={suivreBas} onScroll={e=>{
      const zone=e.currentTarget
      if(e.target===zone)enBas.current=zone.scrollHeight-zone.clientHeight-zone.scrollTop<40
    }}>
      {!compact&&<header><b>Shape · {surfaceId}</b><small>Atelier non officiel · Services de l’État</small></header>}
      <section ref={journal} hidden={!discussion||(!filProjet&&compact&&attente)} aria-live="polite" onScroll={e=>{
        const zone=e.currentTarget
        enBas.current=zone.scrollHeight-zone.clientHeight-zone.scrollTop<40
      }}>
        {!compact&&!dialogue.length&&<><h2>Quel écran créer ?</h2><p>Décrivez son contenu, puis précisez les changements souhaités.</p></>}
        {dialogue.map((m,i)=><p key={i} className={m.role}>{compact&&couple&&m.role==='assistant'&&<span className="avatar-a2d"><Signature/></span>}{(m.pieces??(m.piece?[m.piece]:[])).map(p=>miniature(p,m.statut||tr('Envoi en cours…','Sending…')))}{m.affiche?<span className="carte-esquisse"><strong>{m.affiche[0]}</strong>{m.affiche.slice(1).map((l,j)=><span key={j}>{l}</span>)}</span>:m.content}</p>)}
        {attente&&!compact&&<p>Réponse en cours…</p>}
      </section>
      <form onSubmit={e=>{e.preventDefault();envoyer()}}>
        {!compact&&<label><input type="checkbox"  checked={image} onChange={e=>illustrer(e.target.checked)}/> Joindre la planche {cible&&' · Cible '+cible}</label>}
        <textarea aria-label={repondre?'Votre réponse':'Demande'} autoFocus={compact} aria-keyshortcuts="Enter"
          onKeyDown={e=>{
            if(e.key!=='Enter'||e.shiftKey||e.nativeEvent.isComposing||e.nativeEvent.keyCode===229)return
            e.preventDefault()
            if(!e.repeat&&!indisponible&&demande.trim())e.currentTarget.form?.requestSubmit()
          }}
          placeholder={repondre?'Votre réponse…':compact?tr('Votre demande…','Describe a change…'):'Décrire un écran ou une retouche…'} value={demande} onChange={e=>saisir(e.target.value)}/>
        <button className="envoi" aria-label={tr('Envoyer','Send')} title={tr('Envoyer','Send')} disabled={indisponible||!demande.trim()}>{compact&&attente?<span className="attente" aria-hidden="true"/>:compact?<Icone nom={couple?"Envoi":"Envoyer"}/>:"Envoyer"}</button>
        {compact&&<div className="actions-chat">
          <Pieces choisir={ajouterImages} total={refs.length} inserer={reprendre} bloque={indisponible} vision={vision} fichiers={fichiers} erreur={signaler} lire={lireFichier}/>
          <button type="button" className="discussion" aria-expanded={discussion} onClick={basculer}><Icone nom="Discussion"/>{discussion?tr('Masquer','Hide'):tr('Historique','History')}</button>
        </div>}
        <div className="annexes-chat">
          {compact&&!!selection.length&&<div className="ligne-selection"><span className="selection-chat"><small>{tr("Sélection","Selection")} · {selection.map(id=>noms[id]??id).join(', ')}</small>
            <button type="button" aria-label={tr('Retirer la sélection','Clear selection')} title={tr('Retirer la sélection','Clear selection')} onClick={retirerSelection}>×</button></span>
            {filProjet&&bouton&&<button type="button" className="previsualiser" disabled={indisponible||!demande.trim()}
              onClick={()=>void envoyer(undefined,undefined,'apercu')}>{tr('Prévisualiser','Preview')}</button>}
          </div>}
        {piece&&!attente&&<div className="references">
          {pieces.map(p=><div key={p.numero??0} className="piece-jointe">
            {miniature(p,tr('Agrandir','Enlarge'))}
            <button type="button" aria-label={pieces.length===1?'Retirer la pièce jointe':tr('Retirer ','Remove ')+(p.numero?'Image '+p.numero:p.nom)} disabled={lecture} onClick={()=>joindre(pieces.filter(x=>x!==p))}>×</button>
          </div>)}
        </div>}
        {lecture&&<span role="status">Lecture des images…</span>}
        {compact&&etat&&<output>{etat}</output>}
        {erreur&&<span role="alert">{erreur}</span>}
        </div>
      </form>
    </aside>
    {!seul&&<div className="apercu"><header>Surface en direct <small>{etat}</small><Fenetres surface={surfaceId}/></header>
      <Gestes catalogue={catalogue} action={action} afficher={afficher} cible={cible} viser={viser} surfaceId={surfaceId} surface={s=>{surface(s);saisir('')}} demander={saisir}/>
    </div>}
  </div>
}
