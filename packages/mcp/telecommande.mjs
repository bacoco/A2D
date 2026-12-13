import {schemaPlan} from './pages.mjs'
import {lireImage} from '../chatbot/piece.mjs'
import {z} from 'zod'
import {randomUUID} from 'node:crypto'

export function telecommande(outil,options,chaine){
  const vues=options.vues??=new Map()
  const ref={surfaceId:chaine}
  const actions=['ouvrir_chat','fermer_chat','maintien','demander_micro','abandonner','couper_micro','Conversation','Édition','Pages','Style',
    'saisir','envoyer','choisir_micro','joindre_image','joindre_planche','retirer_piece','inserer_dictee','inserer_remarques','nouvelle_demande','repondre','afficher_plan','fermer_plan']
  outil('etat_telecommande',ref,'Lire la disponibilité, le mode et le statut du micro et de la discussion.',a=>{
    const v=vues.get(a.surfaceId)
    return {connectee:!!v,...v?.etat}
  })
  outil('commander_telecommande',{...ref,action:z.enum(actions),valeur:z.string().max(240000).optional()},
    'Piloter la fenêtre par son surfaceId initial. valeur contient le texte pour saisir ou repondre, le JSON sérialisé pour afficher_plan, une URL data base64 pour joindre_image (ajouter jusqu’à 4 références), le numéro pour retirer_piece (sans valeur pour tout retirer), un identifiant pour choisir_micro. Lire etat_telecommande après envoi. Le micro exige un geste local.',async a=>{
      const v=vues.get(a.surfaceId)
      if(!v)throw Error('Télécommande fermée.')
      if(v.attente)throw Error('Commande précédente en cours.')
      if(a.action==='afficher_plan')a.valeur=JSON.stringify(schemaPlan(chaine).parse(JSON.parse(a.valeur)))
      if(a.action==='joindre_image'&&!lireImage(a.valeur))throw Error('Image invalide.')
      const id=randomUUID()
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{delete v.attente;reject(Error('Commande sans réponse.'))},5000)
        v.attente={id,fin:erreur=>{
          clearTimeout(timer)
          delete v.attente
          if(erreur)reject(Error(erreur))
          else resolve({action:a.action,...v.etat})
        }}
        v.envoyer({action:a.action,valeur:a.valeur,id})
      })
    })
  outil('signaler_telecommande',{...ref,fenetre:z.string(),etat:z.object({
    brouillonPlan:z.unknown().optional(),entree:z.string().optional(),micros:z.array(z.object({id:z.string(),nom:z.string()})).optional(),
    resultat:z.string().optional(),erreur:z.string().optional(),reponse:z.string().optional(),piece:z.string().optional(),directive:z.string().optional(),question:z.string().optional(),
    onglet:z.string().optional(),active:chaine.optional(),outil:z.string().optional(),plan:z.boolean().optional(),disposition:z.string().optional(),invitation:z.boolean(),mode:z.string(),statut:z.string(),chat:z.boolean(),discussionDisponible:z.boolean()
  }),id:z.string().optional(),erreur:z.string().optional()},'Publier l’état de la télécommande.',a=>{
    const v=vues.get(a.surfaceId)
    if(v?.fenetre!==a.fenetre)return {actif:false}
    v.etat=a.etat
    if(a.id&&v.attente?.id===a.id)v.attente.fin(a.erreur)
    return {actif:true}
  },true)
}

export function connecter(options,res,url){
  const surfaceId=url.searchParams.get('surface')
  const fenetre=url.searchParams.get('fenetre')
  if(!surfaceId||!fenetre)return res.writeHead(400).end()
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
  const envoyer=data=>res.write('data: '+JSON.stringify(data)+'\n\n')
  const v={fenetre,envoyer}
  const precedente=options.vues.get(surfaceId)
  if(precedente&&precedente.fenetre!==fenetre&&options.prises?.get(surfaceId)?.blocs){
    envoyer({remplacee:true})
    res.end()
    return
  }
  precedente?.attente?.fin('Télécommande remplacée.')
  precedente?.envoyer({remplacee:true})
  options.vues.set(surfaceId,v)
  envoyer({pret:true})
  res.on('close',()=>{
    if(options.vues.get(surfaceId)===v)options.vues.delete(surfaceId)
    v.attente?.fin('Télécommande fermée.')
  })
}
