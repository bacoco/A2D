import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import plan from '../../examples/ink-club.json' with {type:'json'}
import {essai} from './local.mjs'
import {verifierLiens} from './retouche-graphe.mjs'
let nb=0
// Seule l’inférence est simulée. La conversation, le MCP, les captures et la
// décision passent par le serveur de Shape. Le faux modèle refuse tout outil
// capable de publier une modification sans accord.
const modele=createServer(async(req,res)=>{
  let paquets=[]
  for await (const x of req)paquets.push(x)
  const {tools}=JSON.parse(Buffer.concat(paquets))
  if(tools?.length!==1||tools[0].function.name!=='proposer_retouche'){res.writeHead(500).end();return}
  nb++
  const proposition={name:'proposer_retouche',arguments:JSON.stringify({texte:'Choisir un atelier',rayon:18})}
  const message={role:'assistant',content:'',tool_calls:[{id:'p',type:'function',function:proposition}]}
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({choices:[{message}]}))
})
await new Promise(ok=>modele.listen(0,'127.0.0.1',ok))
try{
 await essai(async({url,appel})=>{
  await appel('valider_plan',plan)
  await appel('piloter_page',{active:'home',mode:'Montrer'})
  const surfaceId='home'
  const {version,revision}=await appel('lire_contexte',{surfaceId})
  await appel('enregistrer_contexte',{surfaceId,version,revision,selection:[{id:'action_0'}]})
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true})
  const lire=async()=>(await appel('lire_surface',{surfaceId})).components.find(c=>c.id==='action_0').libelle
  const verifierParcours=async()=>assert.equal(verifierLiens(plan.pages,await appel('lire_parcours'),plan.liens),6)
  try{
    const p=await b.newPage({locale:'fr-FR',viewport:{width:390,height:900}})
    await p.addInitScript(()=>sessionStorage.setItem('microCoupe','1'))
    await p.goto(url+'/?voix&duo&surface=home')
    const txt=p.locator('.conversation textarea')
    const btn=p.getByRole('button',{name:'Prévisualiser',exact:true})
    await btn.waitFor()
    for(const action of ['Rejeter','Appliquer']){
      await txt.fill('Renomme-le « Choisir un atelier » et arrondis-le à 18 px.')
      if(action==='Rejeter')await btn.click()
      else await btn.press('Enter')
      await p.locator('dialog.retouche img').last().waitFor()
      assert.equal(await p.locator('dialog.retouche img').last().getAttribute('alt'),'Choisir un atelier')
      assert.equal(await lire(),'Choose a session')
      await verifierParcours()
      await p.getByRole('button',{name:action,exact:true}).click()
      await p.locator('dialog.retouche').waitFor({state:'detached'})
      assert.equal(await lire(),action==='Rejeter'?'Choose a session':'Choisir un atelier')
      await verifierParcours()
      console.log(action,await lire())
    }
    await p.getByRole('button',{name:'Annuler la retouche du bouton'}).click()
    await p.locator('.retouche-annuler').waitFor({state:'detached'})
    assert.equal(await lire(),'Choose a session')
    await verifierParcours()
    assert.equal(nb,2)
    console.log("Annulation, deux passages par l’outil de proposition seul, graphe restauré.")
  }finally{await b.close()}
 },{HOME:process.env.HOME,A2UI_MODEL:'simulation',A2UI_BASE_URL:'http://127.0.0.1:'+modele.address().port+'/v1',A2UI_VISION:'1'},true)
}finally{modele.close()}
