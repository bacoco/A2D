import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
const url='http://127.0.0.1:5190'
const composants=[{id:'root',component:'Page',enfants:['titre','note']},{id:'titre',component:'Titre',texte:'Demandes',niveau:1},
  {id:'note',component:'Libre',html:'<strong>Chronologie personnalisée</strong>'}]
const outil=(name,args)=>({role:'assistant',content:'',tool_calls:[{id:'appel',type:'function',function:{name,arguments:JSON.stringify({surfaceId:'ecran',...args})}}]})
let tour=0
const faux=createServer(async(req,res)=>{
  assert.equal(req.url,'/v1/chat/completions')
  assert.equal(req.headers.authorization,undefined)
  let s=''
  for await(const b of req)s+=b
  const {tools,tool_choice,messages}=JSON.parse(s)
  const dernier=messages.at(-1)
  console.log('Simulation',++tour,dernier.role)
  let message
  if(!tools){
    const createSurface={surfaceId:'autre',catalogId:doc.catalogId,components:composants}
    message={role:'assistant',content:'<a2ui-json>'+JSON.stringify([{version:'1.0',createSurface}])+'</a2ui-json>'}
  }else{
    assert.equal(tool_choice,'auto')
    assert.ok(!tools.some(t=>t.function.name.startsWith('a2ui_')))
    if(tour===1){
      assert.ok(dernier.content.find(c=>c.type==='image_url').image_url.url.startsWith('data:image/png;base64,iVBOR'))
      message=outil('creer_surface',{composants:composants.map(c=>c.id==='titre'?{...c,niveau:12}:c)})
    }else if(tour===2){
      assert.match(dernier.content,/VALIDATION_FAILED/)
      message=outil('creer_surface',{composants})
    }else if(tour===3||tour===5){
      assert.ok(dernier.content.find(c=>c.type==='image_url').image_url.url.startsWith('data:image/png;base64,iVBOR'))
      message={role:'assistant',content:'Modification appliquée.'}
    }else if(dernier.role==='user')message=outil('retoucher',{id:'titre',proprietes:{texte:'Mes demandes'}})
    else message={role:'assistant',content:'Modification appliquée.'}
  }
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({choices:[{message}]}))
})
await new Promise(r=>faux.listen(5188,'127.0.0.1',r))
const enfant=spawn(process.execPath,['serveur.mjs'],{env:{PATH:process.env.PATH,A2UI_SIMULATION:'1',A2UI_VISION:'1',A2UI_PORT:'5190'}})
const ab=async(...args)=>(await promisify(execFile)('agent-browser',['--session','a2dsfr-produit',...args])).stdout.trim()
try{
  const pret=await Promise.race([once(enfant.stdout,'data'),once(enfant,'exit')])
  assert.equal(String(pret[0]).trim(),url)
  await ab('open',url)
  await ab('wait','textarea')
  await ab('click','.conversation input')
  for(const [demande,titre] of [['Créer un titre Demandes et une chronologie personnalisée','Demandes'],['Renommer le titre Mes demandes','Mes demandes']]){
    await ab('fill','textarea',demande)
    await ab('click','.conversation button')
    await ab('wait','.conversation button:enabled')
    console.log(await ab('get','text','.assistant:last-child'))
    assert.equal(await ab('get','text','main h1'),titre)
    assert.equal(await ab('get','text','main aside div strong').catch(()=>''),'Chronologie personnalisée')
    console.log('Titre affiché',titre)
    if(titre==='Demandes')await ab('click','.conversation input')
  }
  if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/essais/produit/simulation.png')
  const r=await fetch(url+'/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({surfaceId:'autre',mode:'texte',demande:'Un écran'})})
  console.log(await r.json())
  await ab('wait','250'); await ab('select','select[aria-label="Écran"]','autre')
  await ab('wait','[data-surface=autre] h1')
  assert.equal(tour,6)
  assert.equal(await ab('errors'),'')
}finally{enfant.kill();faux.close()}
