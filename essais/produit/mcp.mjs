import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {COMPOSANTS,DONNEES} from '../../catalogues/dsfr/exemples.mjs'
const origine='http://127.0.0.1:5187'
const client=new Client({name:'demonstration',version:'1'},{capabilities:{extensions:{'org.a2ui/ui':{}}}})
await client.connect(new StreamableHTTPClientTransport(new URL(origine+'/mcp')))
const ab=async(...args)=>(await promisify(execFile)('agent-browser',['--session','a2dsfr-produit',...args])).stdout.trim()
const surfaceId='demo_'+Date.now()
async function appel(name,args={},refus=false){
  const r=await client.callTool({name,arguments:{surfaceId,...args}})
  console.log(name,r.isError?r.content[0].text:'accepté')
  assert.equal(!!r.isError,refus)
  return r.content
}
const lire=async id=>JSON.parse((await appel('lire_surface',{id}))[0].text).components[0]
console.log((await client.listTools()).tools.map(t=>t.name))
for(const {uri} of (await client.listResources()).resources){
  const [r]=(await client.readResource({uri})).contents
  assert.ok(r.blob||r.text)
  console.log(uri,r.mimeType)
}
await ab('set','viewport','1440','900')
await ab('open',origine+'/?capture='+surfaceId)
await appel('lister_composants')
await appel('decrire_composant',{nom:'Titre'})
await appel('valider',{composants:COMPOSANTS})
const [,r]=await appel('creer_surface',{composants:COMPOSANTS,donnees:DONNEES})
assert.deepEqual(JSON.parse(r.resource.text),JSON.parse((await client.readResource({uri:r.resource.uri})).contents[0].text))
await ab('wait','main h1')
await ab('fill','main .fr-grid-row input.fr-input','Camille')
await ab('eval','window.voisin=document.querySelector("main .fr-grid-row input.fr-input");true')
await appel('retoucher',{id:'titre',proprietes:{texte:'Révision'}})
await ab('wait','--text','Révision')
assert.equal(await ab('eval','window.voisin===document.querySelector("main .fr-grid-row input.fr-input")&&window.voisin.value==="Camille"'),'true')
await appel('retoucher',{id:'titre',proprietes:{niveau:8}},true)
assert.equal((await lire('titre')).texte,'Révision')
await appel('modifier_composants',{composants:[{...COMPOSANTS[2],texte:'Version finale'}]})
await appel('deplacer_composant',{id:'titre',parent:'root',position:0})
assert.equal((await lire('root')).enfants[0],'titre')
await appel('retirer_composant',{id:'titre'})
assert.ok(!(await lire('root')).enfants.includes('titre'))
await appel('annuler')
await appel('modifier_donnees',{donnees:{nom:'Zoé',message:'Nouvelle valeur'}})
await ab('wait','--text','Nouvelle valeur')
await ab('reload')
await ab('wait','--text','Version finale')
assert.equal(await ab('get','value','main .fr-grid-row input.fr-input'),'Zoé')
console.log('Reconnexion',await ab('get','text','main h1'))
assert.equal(JSON.parse((await appel('versions'))[0].text).length,7)
await appel('a2ui_action',{sourceComponentId:'seul',name:'seul'})
await appel('a2ui_error',{code:'VALIDATION_FAILED',message:'Essai'})
const [image,carte]=await appel('capturer',{reperes:true})
assert.equal(JSON.parse(carte.text)[2],'titre')
console.log(carte.text)
const png=Buffer.from(image.data,'base64')
assert.equal(png.toString('ascii',1,4),'PNG')
writeFileSync('essais/produit/mcp.png',png)
assert.equal(await ab('errors'),'')
console.log('PNG',png.length)
await client.close()
