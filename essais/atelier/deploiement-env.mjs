// Dans un clone de recette sans .env : le test construit Shape avec un sous-chemin et simule les API de modèles.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,mkdir,writeFile,unlink,rm,readdir,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
const executer=promisify(execFile)
const source=process.env.SHAPE_AVANT
const preuves=process.env.SHAPE_PREUVES??resolve('essais/dictee')
const port=source?16101:16103
const cdp=source?16102:16104
const prefixe=source?'/':'/recette/'
const url='http://127.0.0.1:'+port+prefixe.slice(0,-1)
const dossier=await mkdtemp(join(tmpdir(),'shape-essai-env-'))
const requetes=[]
const services=createServer(async(req,res)=>{
  const json=valeur=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(valeur))
  if(req.url==='/v1/models')return json({data:['chat-recette','voix-recette','voix-refusee'].map(id=>({id}))})
  if(req.url==='/model_group/info')return json({data:[{model_group:'chat-recette',mode:'chat'},...['voix-recette','voix-refusee'].map(model_group=>({model_group,mode:'audio_transcription'}))]})
  const blocs=[];for await(const b of req)blocs.push(b)
  const corps=Buffer.concat(blocs)
  if(req.url==='/v1/chat/completions')return json({choices:[{message:{tool_calls:[{id:'essai',type:'function',function:{name:'noter',arguments:'{"valeur":1}'}}]}}]})
  if(req.url==='/v1/audio/transcriptions'){
    const f=await new Request('http://127.0.0.1/essai',{method:'POST',headers:{'Content-Type':req.headers['content-type']},body:corps}).formData()
    requetes.push([f.get('model'),f.get('language'),f.get('response_format'),!!req.headers.authorization])
    if(f.get('model')!=='voix-recette'||f.get('response_format')!=='verbose_json'||f.get('language')!=='fr')return res.writeHead(400).end()
    return json({text:'',segments:[]})
  }
  res.writeHead(404).end()
})
services.listen(0,'127.0.0.1');await once(services,'listening')
const relais='http://127.0.0.1:'+services.address().port+'/v1'
const publication=join(dossier,'publication');await mkdir(publication)
const cleFictive='CLE_FICTIVE_QUI_DOIT_RESTER_COTE_SERVEUR'
const config={A2UI_PORT:'16100',A2UI_BASE_PATH:prefixe,A2UI_DOSSIER:join(dossier,'projet'),A2UI_BASE_URL:relais,A2UI_MODEL:'chat-recette',A2UI_VISION:'0',A2UI_TRANSCRIPTION_BASE_URL:relais,A2UI_TRANSCRIPTION_MODEL:'voix-refusee',A2UI_TRANSCRIPTION_FORMAT:'verbose_json',ALBERT_API_KEY:cleFictive,A2UI_EXPORT_DIR:publication,A2UI_EXPORT_URL:'https://maquettes.example.invalid/partage/'}
const env={PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:String(port)}
let serveur,ferme,navigateur,fichier
try{
  if(!source){
    const cheminEnv=resolve('.env')
    await writeFile(cheminEnv,Object.entries(config).map(([k,v])=>k+'='+v).join('\n')+'\n',{flag:'wx',mode:0o600})
    fichier=cheminEnv
    await executer('npm',['run','build'],{env,maxBuffer:16000000,timeout:60000})
    for(const nom of await readdir('dist',{recursive:true})){
      if(/\.(?:html|js|css)$/.test(nom))assert.ok(!(await readFile(join('dist',nom))).includes(cleFictive))
    }
  }
  serveur=spawn(process.execPath,['serveur.mjs','--conserver'],{cwd:source||process.cwd(),env:source?{...env,...config,A2UI_PORT:String(port)}:env,stdio:['ignore','pipe','inherit']})
  ferme=once(serveur,'exit')
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),url)
  const outil=async(name,arguments_)=>{
    const r=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:arguments_})})
    const j=await r.json();assert.ok(!j.isError,j.content[0].text);return JSON.parse(j.content[0].text)
  }
  await outil('valider_plan',{pages:[{id:'recette',nom:'Recette',composants:[{id:'root',component:'Page',enfants:['titre']},{id:'titre',component:'Titre',texte:'Recette de configuration',niveau:1}]}],liens:[],revision:0})
  await outil('piloter_page',{active:'recette',mode:'Utiliser'})
  navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true,env:{PATH:process.env.PATH,HOME:process.env.HOME},args:['--remote-debugging-port='+cdp]})
  const page=await navigateur.newPage({locale:'fr-FR',viewport:{width:720,height:840}})
  await page.goto(url+'/?voix&duo&surface=recette')
  await page.locator('details.audio > summary').click()
  const voix=page.getByText('Modèle de la voix',{exact:false}).locator('select')
  await voix.locator('option[value="voix-recette"]').waitFor({state:'attached'})
  const options=await voix.locator('option').evaluateAll(elements=>elements.map(o=>[o.value,o.textContent,o.disabled]))
  console.log(source?'Avant ·':'Après ·','Options de voix',JSON.stringify(options))
  await page.bringToFront()
  await executer(process.execPath,['node_modules/agent-browser/bin/agent-browser.js','--session','shape-env-'+cdp,'--cdp',String(cdp),'screenshot',join(preuves,source?'menu-avant.png':'menu-apres.png')])
  if(source){
    assert.ok(options.some(([id,,disabled])=>id==='voix-refusee'&&!disabled))
    assert.equal(requetes.length,0)
  }else{
    assert.ok(options.some(([id,texte,disabled])=>id==='voix-refusee'&&disabled&&texte.includes('indisponible')))
    assert.ok(requetes.every(([,langue,format,auth])=>langue==='fr'&&format==='verbose_json'&&!auth))
    assert.deepEqual(new Set(requetes.map(r=>r[0])),new Set(['voix-recette','voix-refusee']))
    const choix=page.waitForResponse(r=>r.url()===url+'/llm'&&r.request().method()==='POST'&&r.request().postDataJSON().name==='choisir_modele')
    await voix.selectOption('voix-recette')
    const resultatChoix=await (await choix).json()
    assert.deepEqual(JSON.parse(resultatChoix.content[0].text),{role:'transcription',modele:'voix-recette'})
    const statut=await (await fetch(url+'/atelier')).json()
    assert.equal(statut.modele,'chat-recette');assert.equal(statut.albert,true)
    assert.deepEqual(await (await fetch(url+'/exporter')).json(),{destination:config.A2UI_EXPORT_URL})
    const resultat=await executer('npm',['run','-s','piloter','--','lire_projet'],{env,timeout:15000})
    assert.match(resultat.stdout,/recette/)
    console.log('Le .env configure le préfixe, les modèles, le format audio, le dossier et l’URL d’export. Le port fourni par le processus garde la priorité.')
    console.log('La télécommande refuse le modèle incompatible, accepte la voix compatible sans clé et le lanceur piloter retrouve le projet.')
    console.log('La clé fictive d’Albert reste côté serveur, absente des fichiers du navigateur et des requêtes vers le relais simulé.')
    console.log('Requêtes de transcription simulées',JSON.stringify(requetes))
  }
}finally{
  await navigateur?.close()
  if(serveur&&serveur.exitCode===null&&serveur.signalCode===null)serveur.kill()
  if(ferme)await ferme
  await new Promise(ok=>services.close(ok))
  if(fichier)await unlink(fichier)
  await rm(dossier,{recursive:true,force:true})
}
