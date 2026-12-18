// Recette facultative avec les modèles configurés et le WAV synthétique fourni. Construire Shape avant de lancer ce test.
import '../../packages/env.mjs'
import assert from 'node:assert/strict'
import {spawn,execFile} from 'node:child_process'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {setTimeout as attendre} from 'node:timers/promises'
import {promisify} from 'node:util'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
const prefixe=process.env.A2UI_BASE_PATH??'/'
const port=process.env.PORT_ESSAI??'16105'
const base='http://127.0.0.1:'+port+prefixe.slice(0,-1)
const preuves=process.env.SHAPE_PREUVES??resolve('essais/dictee')
const config=Object.fromEntries(Object.entries(process.env).filter(([nom])=>/^(A2UI_|ALBERT_)/.test(nom)))
const env={PATH:process.env.PATH,HOME:process.env.HOME}
const serveur=spawn(process.execPath,['serveur.mjs'],{env:{...config,...env,A2UI_PORT:port,A2UI_BASE_PATH:prefixe,A2UI_DOSSIER:'',A2UI_VISION:'0',A2UI_PUBLIC_ORIGIN:undefined},stdio:['ignore','pipe','inherit']})
const ferme=once(serveur,'exit')
const surfaceId='recette',composants=[{id:'root',component:'Page',enfants:['titre','premier','second']},{id:'titre',component:'Titre',niveau:1,texte:'Recette dictée'},{id:'premier',component:'Bouton',libelle:'Première action',fond:'rouge'},{id:'second',component:'Bouton',libelle:'Valider',priorite:'secondaire'}]
let navigateur
const ab=(...args)=>promisify(execFile)(process.execPath,['node_modules/agent-browser/bin/agent-browser.js','--session','shape-dictee-browser','--cdp','16106',...args])
async function capturer(page,nom){
  const onglets=JSON.parse((await ab('tab','list','--json')).stdout).data.tabs
  const tab=onglets.find(t=>t.url===page.url())
  assert.ok(tab,'Onglet indisponible pour la capture')
  await ab('tab',String(tab.tabId))
  await ab('screenshot',join(preuves,nom+'.png'))
}
async function outil(name,args={}){const r=await fetch(base+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:{surfaceId,...args}})});const j=await r.json();if(j.isError)throw Error(j.content[0].text);return JSON.parse(j.content[0].text)}
try{
 assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),base)
 await outil('valider_plan',{pages:[{id:surfaceId,nom:'Recette',composants}],liens:[],revision:0})
 await outil('piloter_page',{active:surfaceId,mode:'Utiliser'})
 const avant=await outil('lire_surface')
 navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true,env,args:['--remote-debugging-port=16106']})
 const contexte=await navigateur.newContext({locale:'fr-FR',viewport:{width:920,height:840}})
 const maquette=await contexte.newPage()
 await maquette.goto(base+'/?editeur&duo&surface=recette')
 const accueil=maquette.getByRole('button',{name:/^Continuer/})
 await accueil.click()
 await accueil.waitFor({state:'hidden'})
 await maquette.getByRole('heading',{name:'Recette dictée'}).waitFor()
 await capturer(maquette,'dictee-page-avant')
 const telecommande=await contexte.newPage()
 await telecommande.addInitScript(son=>{
   navigator.mediaDevices.getUserMedia=async()=>{
     const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination()
     const src=ctx.createBufferSource()
     src.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(son),c=>c.charCodeAt(0)).buffer)
     src.connect(dest)
     window.parler=async()=>{await ctx.resume();src.start()}
     return dest.stream
   }
 },(await readFile(new URL('../dictee/deux-cibles.wav',import.meta.url))).toString('base64'))
 await telecommande.goto(base+'/?voix&duo&surface=recette')
 await telecommande.bringToFront()
 const micro=telecommande.locator('.prise')
 await micro.waitFor()
 if(await micro.getAttribute('aria-label')==='Activer le micro central')await micro.click()
 await telecommande.waitForFunction(()=>document.querySelector('.prise')?.getAttribute('aria-label')==='Maintenir pour parler')
 await micro.focus()
 await telecommande.keyboard.down('Space')
 await telecommande.waitForFunction(()=>document.querySelector('.prise')?.getAttribute('aria-pressed')==='true')
 await telecommande.evaluate(async()=>window.parler())
 await attendre(700)
 await maquette.locator('[data-noeud="premier"] button').dispatchEvent('click')
 await attendre(2800)
 await maquette.locator('[data-noeud="second"] button').dispatchEvent('click')
 await attendre(2350)
 const reponse=telecommande.waitForResponse(r=>r.url()===base+'/llm'&&r.request().method()==='POST'&&r.request().postDataJSON().name==='terminer_prise',{timeout:125000})
 await telecommande.keyboard.up('Space')
 const transcription=await (await reponse).json()
 assert.ok(!transcription.isError,transcription.content[0].text)
 console.log('Transcription depuis MediaRecorder',JSON.stringify(JSON.parse(transcription.content[0].text)))
 const associations=JSON.parse(transcription.content[0].text).associations
 assert.deepEqual(associations.map(s=>s.candidats.map(c=>c.cible.id)),[['premier'],['second']])
 await maquette.waitForFunction(()=>document.querySelector('[data-noeud="premier"] button')?.style.backgroundColor.includes('blue-france'),undefined,{timeout:80000})
 const prise=await outil('lire_prise')
 const apres=await outil('lire_surface')
 const label=apres.components.find(c=>c.id==='second').libelle
 assert.match(label,/^envoy(?:er|é)$/i,'Le modèle doit retrouver le verbe dicté. L’homophone est contrôlé avec relecture dans dictee-modeles.mjs.')
  console.log('Format réellement enregistré',prise.type,'· durée',prise.duree,'ms · interprétation',JSON.stringify(prise.interpretation))
 await capturer(telecommande,'dictee-navigateur')
 await capturer(maquette,'dictee-page-apres')
 const lot=await outil('lire_proposition')
 await outil('annuler_modifications',{proposition:lot.proposition,version:lot.version,indices:lot.acceptes})
 assert.deepEqual(await outil('lire_surface'),avant)
 const attendu=structuredClone(avant)
 attendu.components.find(c=>c.id==='premier').fond='bleu'
 attendu.components.find(c=>c.id==='second').libelle=label
 assert.deepEqual(apres,attendu)
 console.log('Deux cibles modifiées via le navigateur, puis état initial retrouvé. Le libellé reconnu est',label)
 if(label!=='Envoyer')console.log('Orthographe à préciser : le résultat vocal n’a pas le libellé exact attendu. Voir la recette avec relecture.')
}finally{
 await navigateur?.close()
 if(serveur.exitCode===null&&serveur.signalCode===null)serveur.kill()
 await ferme
}
