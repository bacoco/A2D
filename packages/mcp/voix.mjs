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
  outil('demarrer_prise',{...ref,debut:z.number(),type:z.enum(['audio/webm','audio/wav','audio/mp4','audio/ogg'])},'Démarrer une prise, date en millisecondes Unix.',a=>{
    const ancienne=prises.get(a.surfaceId)
    if(ancienne?.blocs&&Date.now()-ancienne.creation<1800000)throw Error('Une prise est en cours.')
    const p={...a,creation:Date.now(),prise:randomUUID(),blocs:[],taille:0}
    prises.set(a.surfaceId,p)
    return {prise:p.prise}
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
    trouver(a)
    prises.delete(a.surfaceId)
    return {supprime:true}
  })
  outil('terminer_prise',{...session,fin:z.number()},'Transcrire le fichier avec Albert.',async a=>{
    const p=trouver(a)
    if(!p.taille||!p.blocs||p.envoi||a.fin<p.debut)throw Error('Prise non disponible.')
    p.envoi=true
    p.fin=a.fin
    try{
      p.transcription=await transcrire(Buffer.concat(p.blocs),p.type,options.cle)
      return p.transcription
    }finally{delete p.blocs;delete p.envoi}
  })
  outil('lire_prise',ref,'Lire la dernière prise et sa transcription.',a=>{
    const p=prises.get(a.surfaceId)
    if(!p)return {active:false}
    const {blocs,envoi,...etat}=p
    return {...etat,active:!!blocs&&!envoi}
  })
}
