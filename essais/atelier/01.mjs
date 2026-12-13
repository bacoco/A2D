import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({appel,creer,client})=>{
  const noms=(await client.listTools()).tools.map(t=>t.name)
  for(const nom of ['creer_surface','lire_surface'])assert.ok(noms.includes(nom))
  await appel('lire_surface',{},true)
  await creer()
  assert.equal((await appel('lire_surface')).components[0].id,'root')
  console.log('MCP HTTP seul, conversation 404, écran absent puis créé et relu.')
})
