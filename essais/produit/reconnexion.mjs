import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js'
import {serveurMcp} from '../../packages/mcp/outils.mjs'
import {http} from '../../packages/mcp/http.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import assert from 'node:assert/strict'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {COMPOSANTS,DONNEES} from '../../catalogues/dsfr/exemples.mjs'
const coeur=new Coeur(doc)
const options={coeur,doc,exemples:{}}
const extension={'org.a2ui/ui':{rendererCapabilities:{'1.0':{supportedCatalogIds:[doc.catalogId]}}}}
for(const extensions of [extension,undefined]){
  const m=serveurMcp(options)
  const c=new Client({name:'controle',version:'1'},{capabilities:{extensions}})
  const [a,b]=InMemoryTransport.createLinkedPair()
  await m.connect(a)
  await c.connect(b)
  assert.deepEqual(m.server.getClientCapabilities().extensions,extensions)
  assert.ok(c.getServerCapabilities().extensions['org.a2ui/ui'])
  console.log('Capacités reçues',JSON.stringify(extensions))
  await c.close()
}
const ab=async(...args)=>(await promisify(execFile)('agent-browser',['--session','a2dsfr-produit',...args])).stdout.trim()
const s=http(options)
let canal
s.on('request',(req,res)=>{if(req.url==='/flux')canal=res})
await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve))
const surfaceId='test'
coeur.appliquer('creer_surface',{surfaceId,composants:COMPOSANTS,donnees:DONNEES})
try{
  await ab('open','http://127.0.0.1:'+s.address().port+'/?direct')
  await ab('wait','main h1')
  await ab('eval','window.temoin=73')
  const premier=canal
  canal.destroy()
  for(const texte of ['Rattrapage','Suite']){
    coeur.appliquer('retoucher',{surfaceId,id:'titre',proprietes:{texte}})
    await ab('wait','--text',texte)
    assert.notEqual(canal,premier)
    assert.equal(await ab('eval','window.temoin'),'73')
    console.log('Sans rechargement',await ab('get','text','main h1'))
  }
}finally{s.close();s.closeAllConnections()}
