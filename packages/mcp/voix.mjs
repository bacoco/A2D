import {associer,interpreter} from './interpreter.mjs'
import {z} from 'zod'
import {randomUUID} from 'node:crypto'
import {transcrire} from './transcrire.mjs'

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
  outil('apercu_audio',{...session,data:z.string().max(180000)},'Transcrire un extrait provisoire autonome sans modifier la prise ni la maquette.',async a=>{
    const p=trouver(a)
    if(!p.blocs||p.envoi)throw Error('Prise terminée.')
    const {texte}=await transcrire(Buffer.from(a.data,'base64'),p.type,options.cle)
    return {texte}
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
  outil('terminer_prise',{...session,debut:z.number().optional(),fin:z.number(),pauses:z.array(z.tuple([z.number(),z.number()])).default([])},'Transcrire le fichier avec Albert.',async a=>{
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
    try{
      p.transcription=await transcrire(Buffer.concat(p.blocs),p.type,options.cle)
      p.associations=associer(p)
      delete p.precedente
      return {...p.transcription,associations:p.associations}
    }finally{delete p.blocs;delete p.envoi}
  })
  outil('interpreter_prise',{...session,consigne:z.string().max(6000),discussion:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().max(6000)})).max(12).optional()},'Interpréter avec le modèle configuré sans modifier la page.',a=>interpreter(options,a))
  outil('lire_prise',ref,'Lire la dernière prise et sa transcription.',a=>{
    const p=prises.get(a.surfaceId)
    if(!p)return {active:false}
    const {blocs,envoi,precedente,...etat}=p
    return {...etat,active:!!blocs&&!envoi}
  })
}
