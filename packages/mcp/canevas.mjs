import {createHash,randomUUID} from 'node:crypto'
import {z} from 'zod'
import {destinationLien} from './pages.mjs'

// Le nom est déclaratif. Chaque intervention reçoit sa propre clé. Le journal ne garde que son empreinte.
const empreinte=jeton=>createHash('sha256').update(jeton).digest('hex')
const conflit=()=>Error('Cette cible a changé. Relisez le canevas avant de recommencer.')
const refuse=()=>Error('Intervention absente, expirée ou clé incorrecte.')
const demarrage=randomUUID()
const duree=10*60*1000
const cible=(version,id)=>version.etat.components.find(c=>c.id===id)

export function canevas(outil,o,chaine){
  const {coeur}=o
  // Le serveur crée une instance MCP par requête. Seules les annonces sont éphémères.
  const annonces=o.interventions??=new Map()
  const preuve={surfaceId:chaine,intervention:z.string().uuid(),jeton:z.string().uuid()}
  const historique=()=>new Map(coeur.exporter().journal)
  const session=()=>o.projet.session??0
  function actualiser(){
    const pages=historique()
    for(const [cle,a] of annonces){
      const versions=pages.get(a.surfaceId)
      // Le nettoyage après publication attend la lecture suivante. Un échec disque ne consomme pas la clé.
      if(a.expire<=Date.now()||session()!==a.session||!versions||versions.at(-1).origine!==a.origine||
        versions.some(v=>v.intervention?.intervention===cle)||versions[0].numero>a.version)annonces.delete(cle)
    }
    return pages
  }
  function annonce({intervention,surfaceId,jeton}){
    const pages=actualiser()
    const a=annonces.get(intervention)
    if(!a||a.surfaceId!==surfaceId||a.empreinte!==empreinte(jeton))throw refuse()
    return {a,versions:pages.get(surfaceId)}
  }
  // Même une retouche suivie d’un retour à l’ancien texte compte. Ne rien déduire d’un historique tronqué.
  const destination=(v,id)=>o.projet.liens.find(l=>l.source===v.etat.surfaceId&&l.element===id)?.destination??cible(v,id)?.lien
  const change=(versions,{id,version,lien})=>destination(versions.at(-1),id)!==lien||!versions.some(v=>v.numero===version)||
    versions.some(v=>v.numero>version&&v.touches.includes(id))
  const resume=({intervention,id,champ,auteur})=>({intervention,id,champ,auteur})
  outil('lire_canevas',{apercus:z.boolean().optional()},'Écrans, positions, liens, versions et interventions. Avec apercus, inclure les surfaces des 24 premiers écrans dans la limite de 1 Mo.',({apercus})=>{
    const liens=[]
    let budget=1000000
    const noms=new Map(o.projet.noms)
    const pages=[...actualiser()].map(([id,versions],index)=>{
      const derniere=versions.at(-1)
      const enCours=[...annonces.values()].filter(a=>a.surfaceId===id)
        .map(a=>({...resume(a),expire:a.expire,conflit:change(versions,a)}))
      const activite=versions.filter(v=>v.intervention).slice(-5).reverse()
        .map(({numero,intervention:i})=>({...resume(i),version:numero,annulation:i.annulation}))
      const position=o.projet.canevas?.[id]
      for(const c of derniere.etat.components){
        const destination=destinationLien(o.projet.liens,id,c)
        if(destination)liens.push({source:id,element:c.id,destination})
      }
      let surface
      if(apercus&&index<24&&budget>0){
        const contenu=coeur.lire(id)
        const taille=Buffer.byteLength(JSON.stringify(contenu))
        if(taille<=budget){surface=contenu;budget-=taille}
      }
      return {id,position,surface,origine:derniere.origine,nom:noms.get(id)||id,version:derniere.numero,operation:derniere.operation,enCours,activite}
    })
    return {demarrage,revision:o.projet.revisionCanevas??0,liens,session:session(),active:o.navigation?.active??pages[0]?.id,pages}
  })
  outil('commencer_intervention',{surfaceId:chaine,id:chaine,champ:z.enum(['texte','libelle','titre']),
    auteur:z.string().trim().min(1).max(48).regex(/^[\p{L}\p{M}\p{N} ._’-]+$/u),version:z.number().int().positive()},
    'Annoncer une retouche de texte local à la version de lire_canevas. Garder la clé jeton privée. Publier ou abandonner dans les dix minutes.',a=>{
      const versions=actualiser().get(a.surfaceId)
      const v=versions?.at(-1)
      if(!v||v.numero!==a.version)throw conflit()
      const element=cible(v,a.id)
      if(typeof element?.[a.champ]!=='string'||coeur.communs?.types.includes(element.component))
        throw Error('Choisissez un texte simple propre à cette page.')
      if(annonces.size>=32)throw Error('Trop d’interventions en cours. Terminez une intervention ou réessayez plus tard.')
      const jeton=randomUUID(),intervention=randomUUID(),expire=Date.now()+duree
      const lien=destination(v,a.id)
      annonces.set(intervention,{...a,intervention,expire,session:session(),origine:v.origine,lien,empreinte:empreinte(jeton)})
      return {surfaceId:a.surfaceId,intervention,jeton,expire,destination:lien,avant:element[a.champ]}
    })
  outil('abandonner_intervention',preuve,'Retirer sa propre annonce sans modifier le projet.',p=>{
    annonce(p)
    annonces.delete(p.intervention)
    return {abandonnee:true}
  })
  outil('publier_intervention',{...preuve,texte:z.string().trim().min(1).max(4000).regex(/^[^<>]+$/)},
    'Publier le texte annoncé avec sa clé. Si la cible a changé, abandonner et relire le canevas.',p=>{
      const {a,versions}=annonce(p)
      if(change(versions,a))throw conflit()
      const {surfaceId,id,champ,session,empreinte}=a
      return coeur.appliquer('retoucher',{surfaceId,id,proprietes:{[champ]:p.texte}},
        {...resume(a),session,empreinte,lien:a.lien})
    })
  outil('annuler_intervention',preuve,'Annuler avec sa clé la seule retouche publiée, si la cible est restée intacte.',p=>{
    const versions=historique().get(p.surfaceId)
    const rang=versions?.findIndex(v=>v.intervention?.intervention===p.intervention)??-1
    const a=versions?.[rang]?.intervention
    if(!a||a.session!==session()||a.empreinte!==empreinte(p.jeton))throw refuse()
    if(rang===0||change(versions,{id:a.id,lien:a.lien,version:versions[rang].numero}))throw conflit()
    const {id,champ}=a
    const ancien=cible(versions[rang-1],id)[champ]
    return coeur.appliquer('retoucher',{surfaceId:p.surfaceId,id,proprietes:{[champ]:ancien}},
      {...resume(a),annulation:true})
  })
}
