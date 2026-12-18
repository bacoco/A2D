import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16262',url='http://127.0.0.1:'+port,preuves=resolve(process.env.SHAPE_MEDIA??'essais/guidage')
await mkdir(preuves,{recursive:true});const appels=[]
const modele=createServer(async(req,res)=>{
  const blocs=[];for await(const b of req)blocs.push(b);const contenu=Buffer.concat(blocs)
  if(req.url.endsWith('/audio/transcriptions')){appels.push('transcription');assert.ok(contenu.length>100);return res.end(JSON.stringify({text:'Où choisir une séance ?',segments:[{text:'Où choisir une séance ?',start:0,end:1}]}))}
  if(req.method==='GET')return res.end(JSON.stringify({data:[]}))
  const a=JSON.parse(contenu);assert.ok(!a.tools);const question=JSON.parse(a.messages.at(-1).content);appels.push(question.question)
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({id:question.question==='Cible inconnue'?'introuvable':'action_0'})}}]}))
});modele.listen(0,'127.0.0.1');await once(modele,'listening');const adresse='http://127.0.0.1:'+modele.address().port+'/v1'
const serveur=spawn(process.execPath,['serveur.mjs'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:'',A2UI_BASE_URL:adresse,A2UI_MODEL:'guide-test',A2UI_TRANSCRIPTION_BASE_URL:adresse,A2UI_TRANSCRIPTION_MODEL:'voix-test',A2UI_TRANSCRIPTION_FORMAT:'verbose_json'},stdio:['ignore','pipe','inherit']})
const ferme=once(serveur,'exit');let chrome
async function appel(name,args={}){const r=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})});const j=await r.json();assert.ok(!j.isError,j.content[0].text);return JSON.parse(j.content[0].text)}
try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),url)
  await appel('valider_plan',plan);await appel('piloter_page',{active:'home',mode:'Utiliser'})
  const pages=async()=>Promise.all(plan.pages.map(p=>appel('lire_surface',{surfaceId:p.id})));const avant=await pages(),theme=await appel('lire_theme')
  chrome=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+fileURLToPath(new URL('../dictee/deux-cibles.wav',import.meta.url))]})
  const c=await chrome.newContext({viewport:{width:1160,height:840},permissions:['microphone']});await c.addInitScript(()=>{
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.__prisesGuide=[];window.__ouverturesGuide=0
    navigator.mediaDevices.getUserMedia=async a=>{window.__ouverturesGuide++;await new Promise(ok=>setTimeout(ok,300));const f=await get(a);window.__prisesGuide.push(...f.getTracks());return f}
  });const p=await c.newPage();p.setDefaultTimeout(10000);await p.goto(url+'/?editeur&duo&surface=home');await p.getByRole('button',{name:/^Continuer/}).click();await p.getByRole('button',{name:'Choose a session'}).waitFor()
  if(process.env.SHAPE_AVANT){await p.screenshot({path:join(preuves,'avant.png')});console.log('Avant : maquette sans guidage.');}
  else{
    const telecommande=await c.newPage();await telecommande.goto(url+'/?voix&duo&surface=home');await p.bringToFront()
    const guide=p.locator('.guidage-commandes')
    const montrer=async(question,source,nom)=>{
      await guide.getByRole('button',{name:'Guide',exact:true}).click();await guide.getByLabel('Où souhaitez-vous aller ?').fill(question);await guide.getByRole('button',{name:'Montrer',exact:true}).click();await guide.getByText(new RegExp(nom+' ·')).waitFor()
      await p.locator(`[data-surface="${source}"] .repere-guidage`).waitFor();await p.waitForTimeout(300)
      assert.equal((await appel('lire_projet')).active,source);assert.equal(await telecommande.locator('.repere-guidage').count(),0);assert.deepEqual(await pages(),avant);assert.deepEqual(await appel('lire_theme'),theme)
    }
    await guide.getByRole('button',{name:'Guide',exact:true}).click();await guide.getByRole('button',{name:'Dicter la question'}).click();assert.ok(await guide.getByRole('button',{name:'Terminer la question orale'}).isDisabled());await p.waitForTimeout(1200);console.log('Prise vocale démarrée');await guide.getByRole('button',{name:'Terminer la question orale'}).click();await guide.getByLabel('Où souhaitez-vous aller ?').evaluate(e=>e.focus());await p.waitForFunction(()=>document.querySelector('.guidage-commandes input')?.value==='Où choisir une séance ?');assert.ok(await p.evaluate(()=>window.__ouverturesGuide===1&&window.__prisesGuide.every(t=>t.readyState==='ended')))
    await guide.getByRole('button',{name:'Montrer',exact:true}).click();await guide.getByText(/Choose a session ·/).waitFor();await p.locator('[data-surface="home"] .repere-guidage').waitFor();assert.equal((await appel('lire_projet')).active,'home')
    console.log('Question transcrite et premier repère observé');await p.screenshot({path:join(preuves,'apres.png')});await p.getByRole('button',{name:'Choose a session'}).click();await p.getByRole('button',{name:'Continue to sign-up'}).click()
    await montrer('Où confirmer ma réservation ?','signup','Confirm booking');await p.setViewportSize({width:600,height:840});await p.locator('[data-surface="signup"] .repere-guidage').waitFor();await p.screenshot({path:join(preuves,'confirmation.png')});await p.getByRole('button',{name:'Confirm booking'}).click()
    await montrer('Comment revenir à l’accueil ?','confirmation','Back to Ink Club');await p.getByRole('button',{name:'Back to Ink Club'}).click();await p.getByRole('button',{name:'Choose a session'}).waitFor()
    await guide.getByRole('button',{name:'Guide',exact:true}).click();await guide.getByLabel('Où souhaitez-vous aller ?').fill('Cible inconnue');await guide.getByRole('button',{name:'Montrer',exact:true}).click();await guide.getByText('Choisissez le contrôle à repérer.').waitFor();assert.equal(await p.locator('.repere-guidage').count(),0)
    await p.locator('[data-surface="home"]').getByRole('button',{name:'Choose a session'}).evaluate(el=>el.style.display='none')
    await guide.getByLabel('Où souhaitez-vous aller ?').fill('Choose a session');await guide.getByRole('button',{name:'Montrer',exact:true}).click();await guide.getByText(/Le contrôle n’est pas visible/).waitFor();assert.equal(await p.locator('.repere-guidage').count(),0)
    assert.deepEqual(await pages(),avant);assert.deepEqual(await appel('lire_theme'),theme);assert.deepEqual(appels,['transcription','Où choisir une séance ?','Où confirmer ma réservation ?','Comment revenir à l’accueil ?','Cible inconnue'])
    console.log('3 repères sur 3, dont une question orale via MediaRecorder et service de transcription simulé. Le guide attend le clic humain, aucun changement de page, de thème, de données ni de télécommande avant ce clic. Cible inconnue ou cachée : aucun repère. Une seule ouverture du micro et piste arrêtée.')
  }
}finally{await chrome?.close();if(serveur.exitCode===null&&!serveur.signalCode)serveur.kill();await ferme;modele.close()}
