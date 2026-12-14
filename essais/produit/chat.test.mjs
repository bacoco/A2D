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
