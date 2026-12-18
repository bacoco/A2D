import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16212',base='http://127.0.0.1:'+port
const preuves=resolve(process.env.SHAPE_MEDIA??'essais/parcours')
await mkdir(preuves,{recursive:true})
const serveur=spawn(process.execPath,['serveur.mjs'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:'',A2UI_SIMULATION:'1'},stdio:['ignore','pipe','inherit']})
const ferme=once(serveur,'exit')
let navigateur
async function appel(name,args={}){
  const r=await fetch(base+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})})
  const j=await r.json();assert.ok(!j.isError,j.content[0].text);return JSON.parse(j.content[0].text)
}
try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),base)
  await appel('valider_plan',plan);await appel('piloter_page',{active:'home',mode:'Utiliser'})
  const projet=(await appel('lire_projet')).espace
  if(!process.env.SHAPE_AVANT)assert.ok(projet,'Identité de projet absente')
  const avant=await Promise.all(plan.pages.map(p=>appel('lire_surface',{surfaceId:p.id})))
  const images=process.env.SHAPE_IMAGES==='1'
  navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),headless:!images,chromiumSandbox:true,args:images?['--auto-select-tab-capture-source-by-title=Maquette · Shape — Agent to Design','--use-fake-ui-for-media-stream']:[]})
  const contexte=await navigateur.newContext({viewport:{width:process.env.SHAPE_ETROIT?390:1160,height:840},acceptDownloads:true})
  if(process.env.SHAPE_REFUS_CAPTURE)await contexte.addInitScript(()=>{navigator.mediaDevices.getDisplayMedia=async()=>{throw new DOMException('Refus de recette','NotAllowedError')}})
  const p=await contexte.newPage();p.setDefaultTimeout(5000)
  await p.goto(base+'/?editeur&duo&surface=home');await p.getByRole('button',{name:/^Continuer/}).click();await p.getByRole('button',{name:'Choose a session'}).waitFor()
  if(process.env.SHAPE_AVANT){await p.screenshot({path:join(preuves,'avant.png')});console.log('Avant : maquette en mode Utiliser',await p.getByRole('button',{name:'Choose a session'}).count())}
  else{
  const barre=p.locator('.parcours-commandes')
  await barre.getByText('Enregistrer un parcours',{exact:true}).click()
  await barre.getByRole('button',{name:images||process.env.SHAPE_REFUS_CAPTURE?'Avec captures de l’onglet':'Étapes seules'}).click()
  await barre.getByText(/Enregistrement · 0 étapes/).waitFor({timeout:15000})
  if(images)await p.waitForTimeout(500)
  if(process.env.SHAPE_REFUS_CAPTURE)await barre.getByText(/Les étapes restent enregistrées/).waitFor()
  async function cliquer(nom,dest,n,rapide=false){
    const bouton=p.getByRole('button',{name:nom});await bouton.scrollIntoViewIfNeeded();if(!rapide)await p.waitForTimeout(250);await bouton.click()
    await p.locator(`[data-surface="${dest}"]:not([hidden])`).waitFor()
    assert.equal((await appel('lire_projet')).active,dest)
    if(n!==undefined)await barre.getByText(new RegExp(`Enregistrement · ${n} étape${n===1?'':'s'}$`)).waitFor()
    await p.waitForTimeout(500)
  }
  await cliquer('Choose a session','sessions',1)
  await cliquer('Continue to sign-up','signup',2)
  await cliquer('Confirm booking','confirmation',3)
  await cliquer('Back to Ink Club','home',4)
  // Tester la pause puis les retours du second parcours. La saisie ne part pas dans le JSON.
  await barre.getByRole('button',{name:'Pause',exact:true}).click()
  await cliquer('Choose a session','sessions');await cliquer('Back','home')
  await barre.getByText('En pause · 4 étapes').waitFor()
  await barre.getByRole('button',{name:'Reprendre'}).click()
  await cliquer('Choose a session','sessions',5);await cliquer('Continue to sign-up','signup',6)
  const champ=p.getByLabel('Full name');await champ.click();await champ.fill('TEMOIN-PARCOURS-456');await champ.press('Tab')
  await barre.getByText('Enregistrement · 7 étapes').waitFor()
  await cliquer('Change session','sessions',8,true);await cliquer('Back','home',9)
  await barre.getByRole('button',{name:'Terminer',exact:true}).click()
  await barre.getByText('Guide du parcours · 9 étapes').waitFor()
  await barre.getByLabel('Nom du guide',{exact:true}).fill('Ink Club — parcours vérifié')
  await barre.getByLabel('Étape 1',{exact:true}).fill('Accueil — choisir une séance.')
  await p.screenshot({path:join(preuves,'apres.png')})
  const fichiers={}
  for(const [nom,suffixe] of [['Exporter JSON','json'],['Exporter HTML','html']]){
    const d=p.waitForEvent('download');await barre.getByRole('button',{name:nom,exact:true}).click();const chemin=join(preuves,'guide.'+suffixe);await (await d).saveAs(chemin);fichiers[suffixe]=chemin
  }
  const json=JSON.parse(await readFile(fichiers.json,'utf8'))
  assert.equal(json.format,'shape-parcours/v1');assert.equal(json.projet,projet);assert.equal(json.titre,'Ink Club — parcours vérifié');assert.equal(json.etapes[0].legende,'Accueil — choisir une séance.')
  assert.deepEqual(json.etapes.map(e=>[e.page,e.destination]),[['home','sessions'],['sessions','signup'],['signup','confirmation'],['confirmation','home'],['home','sessions'],['sessions','signup'],['signup',undefined],['signup','sessions'],['sessions','home']])
  assert.deepEqual(json.etapes.map(e=>e.composant),['action_0','action_0','action_0','action_0','action_0','action_0','nom','retour','retour'])
  assert.ok(json.etapes.every(e=>e.version===1&&e.revision===1&&!e.attente))
  assert.equal(json.etapes.filter(e=>!!e.image).length,images?9:0)
  assert.ok(!JSON.stringify(json).includes('TEMOIN-PARCOURS-456'))
  assert.deepEqual(await Promise.all(plan.pages.map(p=>appel('lire_surface',{surfaceId:p.id}))),avant)
  console.log('9/9 étapes, dont 8 transitions, identités et révisions exactes, pause, légende modifiée ; projet intact.')
  if(images)for(const e of json.etapes){await writeFile(join(preuves,`capture-${e.id}.jpg`),Buffer.from(e.image.split(',')[1],'base64'))}
  await barre.getByRole('button',{name:'Fermer le guide'}).click()
  await barre.getByText('Enregistrer un parcours',{exact:true}).click();await barre.getByRole('button',{name:'Étapes seules'}).click()
  await cliquer('Choose a session','sessions',1)
  const actuel=await appel('lire_projet')
  await appel('reinitialiser_projet',{revision:actuel.revision,action:'nouveau',confirmer:true})
  await barre.getByText('Guide du parcours · 1 étape',{exact:true}).waitFor()
  await barre.getByText(/Le projet a changé/).waitFor()
  assert.notEqual((await appel('lire_projet')).espace,projet)
  console.log('Changement de projet : la prise précédente est arrêtée et reste consultable.')
  await contexte.close();serveur.kill();await ferme
  const lecture=await navigateur.newContext({offline:true})
  const guide=await lecture.newPage(),requetes=[];guide.on('request',r=>{if(/^https?:/.test(r.url()))requetes.push(r.url())})
  await guide.goto(pathToFileURL(fichiers.html).href);assert.equal(await guide.locator('section').count(),9);assert.equal(await guide.locator('img').count(),images?9:0)
  await guide.locator('img').evaluateAll(async elements=>Promise.all(elements.map(img=>img.decode())))
  assert.equal(requetes.length,0);await guide.screenshot({path:join(preuves,'guide-hors-ligne.png')});console.log('Guide lu avec Shape arrêté, 9 étapes et',images?9:0,'captures décodées, zéro requête HTTP(S).')
  }
}finally{
  await navigateur?.close()
  if(serveur.exitCode===null&&!serveur.signalCode)serveur.kill()
  await ferme
}
