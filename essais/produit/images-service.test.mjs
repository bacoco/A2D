import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {PNG} from 'pngjs'
import {dessin} from '../../packages/llm/modele.mjs'
import {demanderImage} from '../../packages/llm/images.mjs'
const png=PNG.sync.write({width:1,height:1,data:Buffer.from([30,60,90,255])})
test('Un service image configurable répond en base64 ou par une URL, sans fuite de clé',async t=>{
  const appels=[]
  const serveur=createServer(async(req,res)=>{
    const blocs=[];for await(const b of req)blocs.push(b);const body=blocs.length?JSON.parse(Buffer.concat(blocs)):null
    appels.push({url:req.url,cle:req.headers.authorization,body})
    if(req.url==='/result.png'){res.setHeader('content-type','image/png');return res.end(png)}
    if(body.prompt==='panne')return res.writeHead(503).end()
    if(body.prompt==='format')return res.end(JSON.stringify({data:[{b64_json:Buffer.from('texte').toString('base64')}]}))
    const data=body.prompt==='url'?{url:'http://127.0.0.1:'+serveur.address().port+'/result.png'}:{b64_json:png.toString('base64')};res.end(JSON.stringify({data:[data]}))
  });serveur.listen(0,'127.0.0.1');await once(serveur,'listening');t.after(()=>serveur.close())
  const c={adresse:'http://127.0.0.1:'+serveur.address().port+'/v1',modele:'image-essai',cle:'cle-fictive'}
  assert.deepEqual((await demanderImage(c,'image','portrait')).octets,png)
  assert.deepEqual((await demanderImage(c,'url','carre')).octets,png)
  assert.equal(appels[0].body.model,c.modele);assert.equal(appels[0].body.size,'768x1344');assert.equal(appels[0].cle,'Bearer cle-fictive');assert.equal(appels[2].cle,undefined)
  await assert.rejects(demanderImage(c,'panne'),/503/);await assert.rejects(demanderImage(c,'format'),/invalide/)
})


test('Une adresse réseau d’images sans clé est configurable par environnement',()=>{
  const a=dessin({A2UI_IMAGES_BASE_URL:'http://sparky:8000/v1',A2UI_IMAGES_MODEL:'local'});assert.equal(a.adresse,'http://sparky:8000/v1');assert.equal(a.cle,undefined)
  assert.throws(()=>dessin({A2UI_IMAGES_BASE_URL:'http://sparky:8000/v1',A2UI_IMAGES_API_KEY:'cle-fictive'}),/non sécurisée/)
})
