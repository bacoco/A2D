// Recette facultative avec les modèles réellement configurés dans l’environnement.
import '../../packages/env.mjs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {configuration,ecoute} from '../../packages/llm/modele.mjs'

const port=process.env.PORT_ESSAI??'16099'
const base='http://127.0.0.1:'+port
const surfaceId='recette'
const composants=[
  {id:'root',component:'Page',enfants:['titre','premier','second']},
  {id:'titre',component:'Titre',niveau:1,texte:'Recette dictée'},
  {id:'premier',component:'Bouton',libelle:'Continuer',fond:'rouge'},
  {id:'second',component:'Bouton',libelle:'Valider',priorite:'secondaire'}
]
const audio=await readFile(new URL('../dictee/deux-cibles.wav',import.meta.url))
const config=Object.fromEntries(Object.entries(process.env).filter(([nom])=>/^(A2UI_|ALBERT_)/.test(nom)))
const serveur=spawn(process.execPath,['serveur.mjs'],{
  env:{...config,PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_BASE_PATH:'/',A2UI_PUBLIC_ORIGIN:undefined,A2UI_DOSSIER:''},
  stdio:['ignore','pipe','inherit']
})
const ferme=once(serveur,'exit')
async function appeler(route,name,args={}){
  const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:{surfaceId,...args}})})
  const resultat=await r.json()
  if(resultat.isError)throw Error(resultat.content[0].text)
  return JSON.parse(resultat.content[0].text)
}
const outil=(name,args)=>appeler('/outil',name,args)
const modele=(name,args)=>appeler('/llm',name,args)
try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),base)
  console.log('Transcripteur',ecoute(process.env).modele,'· format',ecoute(process.env).format,'· interprète',configuration(process.env).modele)
  await appeler('/outil','valider_plan',{pages:[{id:surfaceId,nom:'Recette',composants}],liens:[],revision:0})
  const version=(await outil('versions')).at(-1).numero
  const avant=await outil('lire_surface')
  const {prise}=await outil('demarrer_prise',{debut:1000,type:'audio/wav'})
  const evenements=[{instant:1700,type:'click',version,fenetre:'maquette',cible:{id:'premier'}},
    {instant:4500,type:'click',version,fenetre:'maquette',cible:{id:'second'}}]
  await outil('ajouter_gestes',{prise,evenements})
  console.log('WAV synthétique · 5778 ms · clics aux temps 700 et 3500 ms')
  for(let i=0;i<audio.length;i+=100000)await outil('ajouter_audio',{prise,index:i/100000,data:audio.subarray(i,i+100000).toString('base64')})
  const debut=performance.now()
  const transcription=await modele('terminer_prise',{prise,fin:6778})
  console.log('Transcription',Math.round(performance.now()-debut),'ms',JSON.stringify(transcription))
  assert.deepEqual(transcription.associations.map(s=>s.candidats.map(x=>x.cible.id)),[['premier'],['second']])
  const d=performance.now()
  let interpretation=await modele('interpreter_prise',{prise})
  console.log('Interprétation',Math.round(performance.now()-d),'ms',JSON.stringify(interpretation))
  assert.deepEqual(await outil('lire_surface'),avant)
  const libelle=interpretation.operations.find(o=>o.id==='second')?.proprietes?.libelle
  if(interpretation.question||libelle!=='Envoyer'){
    // L’utilisateur relit la transcription et précise l’orthographe d’un homophone.
    interpretation=await modele('interpreter_prise',{prise,consigne:'Le libellé du deuxième bouton doit être exactement « Envoyer », à l’infinitif.'})
    console.log('Relecture et précision de l’orthographe',JSON.stringify(interpretation))
    assert.deepEqual(await outil('lire_surface'),avant)
  }
  assert.ok(!interpretation.question,interpretation.question)
  const lot=await outil('appliquer_dictee',{prise,version,tour:interpretation.tour})
  console.log('Écarts',JSON.stringify(lot.ecarts))
  const attendu=structuredClone(avant)
  attendu.components.find(c=>c.id==='premier').fond='bleu'
  attendu.components.find(c=>c.id==='second').libelle='Envoyer'
  const apres=await outil('lire_surface')
  await outil('annuler_modifications',{proposition:lot.proposition,version:lot.version,indices:lot.acceptes})
  assert.deepEqual(await outil('lire_surface'),avant)
  console.log('Annulation · état initial retrouvé exactement.')
  assert.deepEqual(apres,attendu)
}finally{
  if(serveur.exitCode===null&&serveur.signalCode===null)serveur.kill()
  await ferme
}
