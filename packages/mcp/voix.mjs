import {associer,changement} from './dictee.mjs'
import {z} from 'zod'
import {randomUUID} from 'node:crypto'

// Aucun modèle ici : la transcription et l'interprétation viennent d'un client, par exemple le module LLM, et sont enregistrées telles quelles.

export function voix(outil,options,chaine){
  const prises=options.prises??=new Map()
  const ref={surfaceId:chaine}
  const session={...ref,prise:z.string().uuid()}
  function trouver(a){
    const p=prises.get(a.surfaceId)
    if(!p||a.prise&&a.prise!==p.prise)throw Error('Prise introuvable.')
    return p
  }
  outil('demarrer_prise',{...ref,reponseA:z.string().uuid().optional(),debut:z.number(),type:z.enum(['audio/webm','audio/wav','audio/mp4','audio/ogg'])},'Démarrer une prise, date en millisecondes Unix. Pour répondre à une question, passer la prise précédente dans reponseA.',a=>{
    const ancienne=prises.get(a.surfaceId)
    if(ancienne?.blocs&&Date.now()-ancienne.creation<1800000)throw Error('Une prise est en cours.')
    const version=options.coeur.versions(a.surfaceId).at(-1)?.numero
    const selection=options.contextes.get(a.surfaceId)?.selection??[]
    if(a.reponseA&&(!ancienne?.transcription||a.reponseA!==ancienne.prise||ancienne.version!==version||ancienne.blocs))
      throw Error('La page ou la prise a changé.')
    const p={...a,version,selection,creation:Date.now(),prise:randomUUID(),blocs:[],taille:0,evenements:[]}
    if(a.reponseA){
      const {historique=[],transcription,associations,evenements,selection,interpretation}=ancienne
      p.selection=selection
      p.historique=[...historique,{texte:transcription.texte,selection,associations,
        gestes:evenements.filter(e=>['click','selection','dessin','dragstart','drop'].includes(e.type)),
        precisions:interpretation?.consigne,question:interpretation?.question}]
      p.precedente=ancienne
    }
    prises.set(a.surfaceId,p)
    return {prise:p.prise}
  })
  outil('ajouter_gestes',{...session,evenements:z.array(z.object({
    instant:z.number(),type:z.string(),version:z.number().int().positive(),fenetre:z.string()
  }).passthrough())},'Ajouter les gestes horodatés de la prise.',a=>{
    const p=trouver(a)
    if(!p.blocs||p.envoi||a.evenements.some(e=>e.instant<p.debut))throw Error('Geste hors prise.')
    p.evenements.push(...a.evenements)
    return {nombre:p.evenements.length}
  })
  outil('ajouter_audio',{...session,index:z.number().int(),data:z.string().max(180000)},'Ajouter un bloc audio en base64.',a=>{
    const p=trouver(a)
    if(!p.blocs||a.index!==p.blocs.length||p.envoi)throw Error('Bloc inattendu.')
    const b=Buffer.from(a.data,'base64')
    if(!b.length||p.taille+b.length>25*1024*1024)throw Error('Audio vide ou supérieur à 25 Mio.')
    p.blocs.push(b)
    p.taille+=b.length
    return {taille:p.taille}
  })
  outil('abandonner_prise',session,'Supprimer une prise.',a=>{
    const p=trouver(a)
    if(p.precedente)prises.set(a.surfaceId,p.precedente)
    else prises.delete(a.surfaceId)
    return {supprime:true}
  })
  outil('terminer_prise',{...session,debut:z.number().optional(),fin:z.number(),pauses:z.array(z.array(z.number()).length(2)).default([])},'Clore la prise et rendre son audio en base64 pour la transcription, à enregistrer ensuite avec enregistrer_transcription.',a=>{
    const p=trouver(a)
    if(!p.taille||!p.blocs||p.envoi||a.fin<p.debut)throw Error('Prise non disponible.')
    if(a.debut!==undefined){
      if(a.debut<p.debut||a.debut>a.fin)throw Error('Horloge incohérente.')
      p.debut=a.debut
    }
    let borne=p.debut
    for(const [de,vers] of a.pauses){
      if(de<borne||vers<de||vers>a.fin)throw Error('Pause incohérente.')
      borne=vers
    }
    p.pauses=a.pauses
    const temps=t=>Math.round(t-p.debut-a.pauses.reduce((n,[x,y])=>n+(y<=t?y-x:0),0))
    p.duree=temps(a.fin)
    p.envoi=true
    p.fin=a.fin
    p.evenements=p.evenements.filter(e=>e.instant>=p.debut&&e.instant<=p.fin&&!a.pauses.some(([x,y])=>x<=e.instant&&e.instant<y)).sort((a,b)=>a.instant-b.instant)
      .map(e=>({...e,ms:temps(e.instant)}))
    const audio=Buffer.concat(p.blocs).toString('base64')
    delete p.blocs
    delete p.envoi
    return {prise:p.prise,type:p.type,duree:p.duree,audio}
  })
  outil('enregistrer_transcription',{...session,texte:z.string().max(60000),segments:z.array(z.object({texte:z.string(),debut:z.number().nonnegative(),fin:z.number().nonnegative()})).min(1).max(2000)},
    'Enregistrer la transcription horodatée d’une prise close, en millisecondes depuis son début. Rend les gestes associés à chaque phrase.',a=>{
      const p=trouver(a)
      if(p.blocs||p.transcription||p.duree===undefined)throw Error('Prise non disponible.')
      if(a.segments.some(s=>s.fin<s.debut))throw Error('Segment invalide.')
      p.transcription={texte:a.texte,segments:a.segments}
      p.associations=associer(p)
      delete p.precedente
      return {...p.transcription,associations:p.associations}
    })
  outil('enregistrer_interpretation',{...session,revisionDesign:z.string().optional(),version:z.number().int().positive(),consigne:z.string().max(6000).default(''),question:z.string().max(2000).default(''),
    operations:z.array(changement).max(50).default([]),modele:z.string().max(200),vision:z.boolean().default(false)},
    'Enregistrer l’interprétation d’une prise transcrite : une question, ou des opérations que appliquer_dictee publiera.',a=>{
      const p=trouver(a)
      if(!p.transcription)throw Error('La transcription absente.')
      const version=options.coeur.versions(a.surfaceId).at(-1)?.numero
      if(!version||version!==a.version||version!==p.version||p.evenements.some(e=>e.version!==version))throw Error('Écran absent ou modifié depuis les gestes.')
      if(!a.question.trim()&&!a.operations.length)throw Error('Question ou opérations attendues.')
      const ancienne=options.propositions?.get(a.surfaceId)
      if(ancienne?.prise===a.prise&&!ancienne.acceptes.length)options.propositions.delete(a.surfaceId)
      const tour=p.tour=(p.tour??0)+1
      p.interpretation={...(a.revisionDesign?{revisionDesign:a.revisionDesign}:{}),question:a.question,operations:a.question.trim()?[]:a.operations,version,consigne:a.consigne,tour,vision:a.vision,modele:a.modele}
      return p.interpretation
    })
  outil('lire_prise',ref,'Lire la dernière prise et sa transcription.',a=>{
    const p=prises.get(a.surfaceId)
    if(!p)return {active:false}
    const {blocs,envoi,precedente,...etat}=p
    return {...etat,active:!!blocs&&!envoi}
  })
}
