import assert from 'node:assert/strict'
import {createServer,request} from 'node:http'
import {once} from 'node:events'
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {commande,environnement} from '../../navigateur.mjs'

// Après A2UI_BASE_PATH=/shape/ npm run build. Le modèle et le proxy sont locaux.
const port=Number(process.env.PORT_ESSAI??15533)
const base='/shape/'
const url=`http://127.0.0.1:${port}${base}`
const session='comparaison-apercu-'+port
const ab=async(...args)=>(await promisify(execFile)(process.execPath,[commande,'--session',session,...args],{env:environnement(),timeout:90000})).stdout.trim()
const colonne=(largeur,...blocs)=>({largeur,blocs})
const plans={
  A:{resume:'Lecture continue',lignes:[[colonne(12,'titre','intro','action_0')]]},
  B:{resume:'Action à droite',lignes:[[colonne(8,'titre','intro'),colonne(4,'action_0')]]},
  C:{resume:'Action au centre',alignement:'centre',lignes:[[colonne(12,'titre')],[colonne(12,'action_0','intro')]]}
}
const modele=createServer(async(req,res)=>{
  let corps='';for await(const bloc of req)corps+=bloc
  const messages=JSON.parse(corps).messages
  const consigne=messages.flatMap(m=>Array.isArray(m.content)?m.content.filter(p=>p.type==='text').map(p=>p.text):[m.content]).join('\n')
  const plan=consigne.includes('Fais ressortir la hiérarchie visuelle.')?plans.C:consigne.includes('Facilite l’accès aux actions.')?plans.B:plans.A
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({choices:[{message:{content:JSON.stringify(plan)}}]}))
})
await new Promise(r=>modele.listen(5188,'127.0.0.1',r))
let expire=false,rediriger=false
const proxy=createServer((req,res)=>{
  const cible=new URL(req.url,url)
  if(expire){
    if(req.method==='GET'&&cible.pathname===base&&!cible.search&&req.headers['sec-fetch-dest']==='document')expire=false
    else if(cible.pathname===base+'llm'||cible.pathname===base+'apercu-variante')return res.writeHead(401).end()
  }
  // Reproduire le retour à l'accueil d'un ancien aperçu après une redirection.
  if(req.method==='GET'&&req.headers['sec-fetch-dest']==='iframe'&&(cible.pathname===base&&cible.searchParams.has('capture')||rediriger&&cible.pathname===base+'apercu-variante'))
    return res.writeHead(303,{Location:base}).end()
  const headers={...req.headers,host:`127.0.0.1:${port}`}
  if(headers.origin)headers.origin=`http://127.0.0.1:${port}`
  const amont=request({hostname:'127.0.0.1',port,path:req.url,method:req.method,headers},r=>{
    res.writeHead(r.statusCode,r.headers);r.pipe(res);res.on('close',()=>r.destroy())
  })
  amont.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()})
  req.pipe(amont)
})
const enfant=spawn(process.execPath,['serveur.mjs'],{env:{...environnement(),A2UI_PORT:String(port),A2UI_BASE_PATH:base,A2UI_PUBLIC_ORIGIN:'https://shape.example.invalid',A2UI_SIMULATION:'1',A2UI_VISION:'1'},stdio:['ignore','pipe','inherit']})
const appeler=async(name,args={},route='outil')=>{
  const rep=await fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})})
  assert.equal(rep.status,200)
  const r=await rep.json();assert.ok(!r.isError,r.content[0].text);return JSON.parse(r.content[0].text)
}
const doc='document.querySelector("iframe[title=Maquette]").contentDocument'
const dans=(s)=>ab('eval',`(()=>{const d=${doc};${s}})()`)
const attendre=(condition)=>ab('wait','--fn',`(()=>{const d=${doc};return ${condition}})()`)
const bouton=(texte)=>dans(`[...d.querySelectorAll('.comparateur button')].find(b=>b.textContent.trim()===${JSON.stringify(texte)}).click();return true`)
const agrandir=lettre=>dans(`d.querySelector('[aria-label="Agrandir ${lettre}"]').click();return true`)
const controle='d.querySelector(\'iframe[title="Tester la proposition"]\')'
try{
  assert.equal(String((await Promise.race([once(enfant.stdout,'data'),once(enfant,'exit')]))[0]).trim(),url.slice(0,-1))
  await new Promise(r=>proxy.listen(port+1,'127.0.0.1',r))
  const projet=await appeler('lire_projet')
  await appeler('valider_plan',{revision:projet.revision,pages:[{id:'vente',nom:'Atelier Démonstration',description:'Une réservation simple pour découvrir les ateliers.',boutons:['Envoyer']}],liens:[]})
  await appeler('piloter_page',{active:'vente',mode:'Montrer'})
  await ab('open',`http://127.0.0.1:${port+1}${base}`)
  await ab('wait','--fn','!![...document.querySelector("iframe[title=Télécommande]").contentDocument.querySelectorAll("button")].find(b=>b.textContent.trim()==="Proposer 3 variantes")')
  await dans('[...d.querySelectorAll("button")].find(b=>b.textContent.includes("Continuer"))?.click();return true')
  await ab('eval','(()=>{const d=document.querySelector("iframe[title=Télécommande]").contentDocument;[...d.querySelectorAll("button")].find(b=>b.textContent.trim()==="Proposer 3 variantes").click();return true})()')
  await attendre('d.querySelectorAll(\'.comparateur button[aria-label^="Agrandir "]\').length===3')
  const lot=JSON.parse(await ab('eval','localStorage.getItem("shape:variantes:/shape:vente")'))
  const donnees=await appeler('lire_variantes',{surfaceId:'vente',lot},'llm')
  const choix=donnees.propositions.find(p=>p.lettre==='B').id
  const avant=await appeler('lire_surface',{surfaceId:'vente'})
  const proposition=await appeler('apercu_variante',{id:choix},'llm')
  await agrandir('B')
  await attendre(`!!${controle}?.contentDocument?.querySelector('main h1, iframe[title="Télécommande"]')`)
  assert.equal(await dans(`return ${controle}.contentDocument.querySelectorAll('iframe').length`),'0')
  await attendre(`${controle}?.style.visibility==='visible'&&!!${controle}?.contentDocument?.querySelector('main h1')`)
  await bouton('← Comparer')
  rediriger=true;await agrandir('A')
  await attendre(`!!d.querySelector('.comparateur [role=alert]')&&!${controle}`)
  await bouton('← Comparer');rediriger=false
  await agrandir('B');await attendre(`${controle}?.style.visibility==='visible'`)
  expire=true;await bouton('Choisir B')
  await attendre('!!d.querySelector(".comparateur [role=alert] a[target=_top]")')
  assert.deepEqual(await appeler('lire_surface',{surfaceId:'vente'}),avant)
  await dans('d.querySelector(".comparateur [role=alert] a[target=_top]").click();return true')
  await attendre('!!d.querySelector(\'[aria-label="Agrandir B"]\')')
  assert.equal(JSON.parse(await ab('eval','localStorage.getItem("shape:variantes:/shape:vente")')),lot)
  await bouton('Choisir B');await attendre('!d.querySelector(".comparateur")')
  assert.deepEqual(await appeler('lire_surface',{surfaceId:'vente'}),proposition)
  console.log('Variante agrandie seule ; redirection interceptée ; HTTP 401 sans modification ; même lot après reconnexion ; B appliquée.')
}finally{
  await ab('close').catch(()=>{});enfant.kill();proxy.closeAllConnections();proxy.close();modele.closeAllConnections();modele.close()
}
