import {test} from 'node:test'
import assert from 'node:assert/strict'
import {agent} from '../../packages/llm/agent.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {COMPOSANTS} from '../../catalogues/dsfr/exemples.mjs'
test('Sans accès, aucun appel. Simulation de neuf appels, aucune mutation partielle.',async t=>{
  const coeur=new Coeur(doc)
  const options={coeur,doc,exemples:{}}
  const client=await clientLocal(options)
  const appel={id:'a',function:{name:'creer_surface',arguments:JSON.stringify({composants:COMPOSANTS})}}
  const requete=t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:{tool_calls:Array(9).fill(appel)}}]}))
  const sans=await agent(client)
  assert.equal((await sans({demande:'Créer'})).modifie,false)
  assert.equal(requete.mock.calls.length,0)
  const simule=await agent(client,{simulation:true,adresse:'http://127.0.0.1:5188/v1'})
  assert.match((await simule({demande:'Créer'})).texte,/huit appels/)
  assert.equal(coeur.instantane().length,0)
  // Neuf lectures de fiches passent : elles ne modifient rien.
  const lecture={id:'b',function:{name:'decrire_composant',arguments:JSON.stringify({nom:'Titre'})}}
  let tour=0
  requete.mock.mockImplementation(async()=>Response.json({choices:[{message:tour++?{content:'Lu.'}:{tool_calls:Array(9).fill(lecture)}}]}))
  assert.doesNotMatch((await simule({demande:'Lire'})).texte,/huit appels/)
  await client.close()
})

test('Pour créer une page, le modèle reçoit la planche des composants puis chaque page d’exemple ; sur une page existante, aucune sans demande',async t=>{
  const coeur=new Coeur(doc)
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')
  // « suivi » n'a pas d'image rendue, comme sur le vrai serveur : la demande doit passer quand même.
  const client=await clientLocal({coeur,doc,exemples:{planche:[],dossier:[],suivi:[]},images:async nom=>{if(nom==='suivi')throw Error('ENOENT');return png.toString('base64')}})
  const corps=[]
  t.mock.method(global,'fetch',async(_,init)=>{corps.push(JSON.parse(init.body));return Response.json({choices:[{message:{content:'Vu.'}}]})})
  const chat=await agent(client,{simulation:true,adresse:'http://127.0.0.1:5188/v1',vision:true})
  const legendes=()=>corps.at(-1).messages.at(-1).content.filter(c=>c.type==='text').map(c=>c.text).join(' | ')
  await chat({demande:'Crée la page',surfaceId:'neuve'})
  assert.match(legendes(),/Catalogue de composants.*\| .*Exemple de page.*dossier/)
  coeur.appliquer('creer_surface',{surfaceId:'existante',composants:COMPOSANTS})
  await chat({demande:'Retouche',surfaceId:'existante'})
  const dernier=corps.at(-1).messages.at(-1).content
  assert.ok(typeof dernier==='string'||!dernier.some(c=>c.type==='text'&&/Catalogue de composants|Exemple de page/.test(c.text)))
  await client.close()
})
