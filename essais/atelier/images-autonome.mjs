import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {mkdtemp,mkdir,writeFile,rename,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16252',base='http://127.0.0.1:'+port,preuves=resolve(process.env.SHAPE_MEDIA??'essais/autonome')
await mkdir(preuves,{recursive:true});const dossier=await mkdtemp(join(tmpdir(),'shape-illustrations-'))
const imageA=PNG.sync.write({width:16,height:16,data:Buffer.from(Array.from({length:16*16*4},(_,i)=>[25,90,150,255][i%4]))})
const imageB=PNG.sync.write({width:16,height:16,data:Buffer.from(Array.from({length:16*16*4},(_,i)=>[190,90,35,255][i%4]))})
const appels=[]
async function fournisseur(nom,image,urlResultat){
  const serveur=createServer(async(req,res)=>{
    if(req.url==='/resultat.png'){appels.push({nom,chemin:req.url,cle:!!req.headers.authorization});res.setHeader('content-type','image/png');return res.end(image)}
    if(req.method==='GET')return res.end(JSON.stringify({data:[{id:nom,mode:'image_generation'}]}))
    const blocs=[];for await(const b of req)blocs.push(b);const a=JSON.parse(Buffer.concat(blocs));appels.push({nom,modele:a.model,chemin:req.url,cle:!!req.headers.authorization,prompt:a.prompt})
    if(a.prompt==='panne')return res.writeHead(503).end()
    if(a.prompt==='format')return res.end(JSON.stringify({data:[{b64_json:'VEVTVA=='}]}))
    res.end(JSON.stringify({data:[urlResultat?{url:'http://127.0.0.1:'+serveur.address().port+'/resultat.png'}:{b64_json:image.toString('base64')}]}))
  });serveur.listen(0,'127.0.0.1');await once(serveur,'listening');return {serveur,adresse:'http://127.0.0.1:'+serveur.address().port+'/v1'}
}
const a=await fournisseur('service-a',imageA,false),b=await fournisseur('service-b',imageB,true)
const serveur=spawn(process.execPath,['serveur.mjs','--conserver'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:join(dossier,'atelier'),A2UI_BASE_URL:a.adresse,A2UI_MODEL:'chat-test',A2UI_IMAGES_BASE_URL:a.adresse,A2UI_IMAGES_MODEL:'service-a',A2UI_IMAGES_API_KEY:'cle-fictive-a',A2UI_TRANSCRIPTION_BASE_URL:a.adresse,A2UI_TRANSCRIPTION_MODEL:'voix-test',A2UI_TRANSCRIPTION_FORMAT:'verbose_json'},stdio:['ignore','pipe','inherit']})
const ferme=once(serveur,'exit')
let chrome
async function appel(name,args={},route='/outil',erreur=false){const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})});const j=await r.json();assert.equal(!!j.isError,erreur,j.content[0].text);return JSON.parse(j.content[0].text)}
const lire=()=>appel('lire_surface',{surfaceId:'home',id:'visuel_0'}).then(s=>s.components[0])
const proposer=(description)=>appel('proposer_image',{surfaceId:'home',id:'visuel_0',description,alternative:'Illustration proposée'},'/llm')
const decider=(p,decision)=>appel('decider_image',{proposition:p.proposition,decision},'/llm')
const empreinte=b=>createHash('sha256').update(b).digest('hex')
try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),base)
  await appel('valider_plan',plan);await appel('piloter_page',{active:'home',mode:'Montrer'});const avant=await lire()
  chrome=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true,args:['--disable-gpu']})
  const c=await chrome.newContext({viewport:{width:1160,height:840},acceptDownloads:true}),p=await c.newPage(),remote=await c.newPage()
  await p.goto(base+'/?editeur&duo&surface=home');await p.getByRole('button',{name:/^Continuer/}).click();await remote.goto(base+'/?voix&duo&surface=home');await remote.getByRole('button',{name:'Édition',exact:true}).click();await p.locator('[data-noeud="visuel_0"] img').click();await remote.getByText('Adresse de l’image',{exact:true}).waitFor();
  if(process.env.SHAPE_AVANT){await remote.screenshot({path:join(preuves,'avant.png')});console.log('Avant : sélection d’un emplacement d’image.');}
  else{
    await remote.getByRole('button',{name:'Générer une illustration'}).click();const modal=remote.getByRole('dialog',{name:'Générer une illustration'});await modal.getByLabel('Description de l’illustration').fill('illustration A');await modal.getByRole('button',{name:'Générer',exact:true}).click();await modal.getByAltText('Aperçu de l’illustration proposée').waitFor();assert.deepEqual(await lire(),avant)
    await remote.screenshot({path:join(preuves,'apercu-image.png')});await modal.getByRole('button',{name:'Annuler',exact:true}).click();await modal.waitFor({state:'detached'});assert.deepEqual(await lire(),avant)
    console.log('Génération A, aperçu puis annulation : image précédente conservée.')
    await remote.getByRole('button',{name:'Générer une illustration'}).click();await modal.getByLabel('Description de l’illustration').fill('illustration A');await modal.getByLabel('Alternative textuelle').fill('Illustration proposée');await modal.getByRole('button',{name:'Générer',exact:true}).click();await modal.getByAltText('Aperçu de l’illustration proposée').waitFor();await modal.getByRole('button',{name:'Accepter l’illustration'}).click();await modal.waitFor({state:'detached'});const sourceA=(await lire()).source;assert.match(sourceA,/^\/images\//);console.log('Acceptation A depuis la télécommande : image appliquée.')
    async function exporter(nom){const {espace,revision}=await appel('lire_projet');const rep=await fetch(base+'/exporter-autonome',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({espace,revision})});assert.equal(rep.status,200,rep.status!==200?await rep.text():'');const html=await rep.text();const f=join(dossier,nom+'.html');await writeFile(f,html);return {f,taille:Buffer.byteLength(html)}}
    await remote.getByRole('button',{name:'Pages',exact:true}).click();const telechargement=remote.waitForEvent('download');await remote.getByRole('button',{name:'Télécharger la maquette autonome (HTML)'}).click();const fichierA=join(dossier,'V1.html');await (await telechargement).saveAs(fichierA);const exportA={f:fichierA,taille:(await readFile(fichierA)).length};console.log('Téléchargement de V1 depuis Pages.')
    await appel('choisir_destination_image',{adresse:b.adresse,modele:'service-b'},'/llm');const seconde=await proposer('illustration B');assert.equal((await lire()).source,sourceA);await decider(seconde,'appliquer');const sourceB=(await lire()).source;assert.notEqual(sourceB,sourceA)
    const exportB=await exporter('V2')
    for(const description of ['panne','format']){await appel('proposer_image',{surfaceId:'home',id:'visuel_0',description,alternative:'Illustration'},'/llm',true);assert.equal((await lire()).source,sourceB)}
    const perime=await proposer('illustration B');await appel('retoucher',{surfaceId:'home',id:'titre',proprietes:{texte:'Titre modifié'}});await appel('decider_image',{proposition:perime.proposition,decision:'appliquer'},'/llm',true);assert.equal((await lire()).source,sourceB)
    assert.ok(appels.some(x=>x.nom==='service-a'&&x.modele==='service-a'&&x.cle));assert.ok(appels.some(x=>x.nom==='service-b'&&x.modele==='service-b'&&!x.cle));assert.ok(appels.some(x=>x.chemin==='/resultat.png'&&!x.cle))
    await c.close();serveur.kill();await ferme;a.serveur.close();b.serveur.close();await mkdir(join(dossier,'rie'))
    for(const [i,v] of [exportA,exportB].entries()){
      const fichier=join(dossier,'rie',`maquette-${i}.html`);await rename(v.f,fichier)
      const contexte=await chrome.newContext({offline:true,viewport:{width:1160,height:840}}),page=await contexte.newPage(),requetes=[]
      page.on('request',r=>{if(/^https?:|^wss?:/.test(r.url()))requetes.push(r.url())});page.on('websocket',s=>requetes.push(s.url()));await page.goto(pathToFileURL(fichier).href)
      const image=page.locator('[data-noeud="visuel_0"] img');await image.waitFor();const src=await image.getAttribute('src');assert.equal(empreinte(Buffer.from(src.split(',')[1],'base64')),empreinte(i?imageB:imageA));await image.evaluate(img=>img.decode())
      await page.getByRole('button',{name:'Choose a session'}).click();await page.getByRole('button',{name:/^Back/}).click();await page.getByRole('button',{name:'Choose a session'}).waitFor();assert.equal(requetes.length,0);await page.screenshot({path:join(preuves,`version-${i+1}.png`)})
      console.log(`V${i+1} : ${v.taille} octets · image ${empreinte(i?imageB:imageA)} · file://, zéro HTTP(S)/WebSocket, retour fonctionnel.`);await contexte.close()
    }
    console.log('Deux destinations testées, base64 et URL, clé A non transmise à B, refus de panne et format, proposition périmée refusée, versions A/B indépendantes.')
  }
}finally{await chrome?.close();if(serveur.exitCode===null&&!serveur.signalCode)serveur.kill();await ferme;a.serveur.close();b.serveur.close();await rm(dossier,{recursive:true,force:true})}
