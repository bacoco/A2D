import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({appel,creer,ab,url})=>{
  await creer()
  await ab('open',url)
  await ab('wait','main h1')
  assert.equal(await ab('get','count','.conversation'),'0')
  await ab('click','nav.outils button:nth-of-type(2)')
  await ab('click','main h1')
  await ab('fill','.inspecteur input[aria-label=texte]','Titre autonome')
  await ab('press','Enter')
  await ab('wait','--text','Titre autonome')
  assert.equal((await appel('lire_surface',{id:'titre'})).components[0].texte,'Titre autonome')
  console.log('Sans conversation, titre affiché et relu par MCP',await ab('get','text','main h1'))
})
