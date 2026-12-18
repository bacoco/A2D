import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,mkdir,writeFile,rename,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16232',url='http://127.0.0.1:'+port
const preuves=resolve(process.env.SHAPE_MEDIA??'essais/autonome')
await mkdir(preuves,{recursive:true})
const dossier=await mkdtemp(join(tmpdir(),'shape-autonome-'))
const serveur=spawn(process.execPath,['serveur.mjs'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:'',A2UI_SIMULATION:'1'},stdio:['ignore','pipe','inherit']})
const ferme=once(serveur,'exit')
let chrome
async function appel(name,args={}){const r=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})});const j=await r.json();assert.ok(!j.isError,j.content[0].text);return JSON.parse(j.content[0].text)}
try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),url)
  const projet=await appel('valider_plan',plan)
  await appel('modifier_theme',{mode:'libre',aspect:'dark',light:{'font-sans':'Geist, sans-serif'},dark:{background:'#161616',foreground:'#ddddee',primary:'#aaaaee'}})
  await appel('modifier_theme',{surfaceId:'home',id:'action_0',light:{radius:'17px'},dark:{radius:'17px'}})
  const rapport=await fetch(url+'/exporter-autonome',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({espace:projet.espace,revision:projet.revision})})
  assert.equal(rapport.status,200,rapport.status!==200?await rapport.text():'')
  const html=await rapport.text();const chemin=join(dossier,'livrable.html');await writeFile(chemin,html)
  await mkdir(join(dossier,'rie'));const fichier=join(dossier,'rie','copie.html');await rename(chemin,fichier)
  serveur.kill();await ferme
  chrome=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true,args:['--disable-gpu']})
  const c=await chrome.newContext({offline:true,acceptDownloads:true,viewport:{width:1160,height:840}}),p=await c.newPage(),requetes=[]
  p.on('request',r=>{if(/^https?:|^wss?:/.test(r.url()))requetes.push(r.url())});p.on('websocket',s=>requetes.push(s.url()));p.on('pageerror',e=>console.log('Erreur navigateur :',e.message))
  await p.goto(pathToFileURL(fichier).href)
  await p.getByRole('button',{name:'Choose a session'}).waitFor({timeout:15000})
  assert.ok(await p.locator('img').first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}))
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('[data-noeud="action_0"] button')).borderRadius==='17px')
  const style=await p.getByRole('button',{name:'Choose a session'}).evaluate(e=>({fond:getComputedStyle(e).backgroundColor,police:getComputedStyle(e).fontFamily}))
  assert.equal(style.fond,'rgb(170, 170, 238)');assert.match(style.police,/Geist/)
  // Les commentaires du lecteur restent utilisables depuis le disque, sans le serveur.
  const panneau=p.locator('.lecteur-commentaires');await panneau.getByRole('button',{name:'Commenter',exact:true}).click();await p.getByRole('button',{name:'Choose a session'}).click();await panneau.getByLabel('Remarque').fill('Commentaire hors réseau');await panneau.getByRole('button',{name:'Ajouter la remarque'}).click();await panneau.getByRole('button',{name:/Reprendre la navigation/}).click()
  await p.getByRole('button',{name:'Choose a session'}).click();await p.getByRole('button',{name:'Continue to sign-up'}).click();await p.getByLabel('Full name').fill('Exemple RIE')
  await p.getByRole('button',{name:'Change session'}).click();await p.getByRole('button',{name:'Continue to sign-up'}).click();assert.equal(await p.getByLabel('Full name').inputValue(),'Exemple RIE')
  await p.getByRole('button',{name:'Confirm booking'}).click();await p.getByRole('button',{name:'Back to Ink Club'}).click();await p.getByRole('button',{name:'Choose a session'}).waitFor()
  await p.screenshot({path:join(preuves,'hors-ligne.png')})
  assert.equal(requetes.length,0,requetes.join('\n'));console.log('HTML déplacé et ouvert en file://, Shape arrêté, GPU désactivé : '+Buffer.byteLength(html)+' octets ; image et police locales, thème sombre, rayon local, commentaire du lecteur, saisie conservée, navigation et retour, 0 requête HTTP(S)/WebSocket.')
}finally{await chrome?.close();if(serveur.exitCode===null&&!serveur.signalCode)serveur.kill();await ferme;await rm(dossier,{recursive:true,force:true})}
