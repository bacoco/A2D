import {z} from 'zod'
import {randomUUID} from 'node:crypto'

export function telecommande(outil,options,chaine){
  const vues=options.vues??=new Map()
  const ref={surfaceId:chaine}
  const actions=['ouvrir_chat','fermer_chat','continu','maintien','demander_micro','pause','reprendre','envoyer','abandonner']
  outil('etat_telecommande',ref,'Lire la disponibilité, le mode et le statut du micro et de la discussion.',a=>{
    const v=vues.get(a.surfaceId)
    return {connectee:!!v,...v?.etat}
  })
  outil('commander_telecommande',{...ref,action:z.enum(actions)},
    'Piloter la télécommande ouverte. Le démarrage du micro exige un geste dans la fenêtre.',async a=>{
      const v=vues.get(a.surfaceId)
      if(!v)throw Error('Télécommande fermée.')
      if(v.attente)throw Error('Commande précédente en cours.')
      const id=randomUUID()
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{delete v.attente;reject(Error('Commande sans réponse.'))},5000)
        v.attente={id,fin:erreur=>{
          clearTimeout(timer)
          delete v.attente
          if(erreur)reject(Error(erreur))
          else resolve({action:a.action,...v.etat})
        }}
        v.envoyer({action:a.action,id})
      })
    })
  outil('signaler_telecommande',{...ref,fenetre:z.string(),etat:z.object({
    invitation:z.boolean(),mode:z.string(),statut:z.string(),chat:z.boolean(),discussionDisponible:z.boolean()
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
