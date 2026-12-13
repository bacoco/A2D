import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({creer,ab,url,appel})=>{
  await creer()
  await ab('open',url)
  await ab('wait','nav.outils select')
  await ab('wait','300')
  await ab('click','nav.outils button:nth-of-type(2)')
  const ordre=async()=>(await appel('lire_surface',{id:'root'})).components[0].enfants
  const avant=await ordre()
  await ab('eval','new MutationObserver(()=>{const h=document.querySelector("[data-noeud=titre].depot h1");if(h&&h.getBoundingClientRect().width&&getComputedStyle(h).boxShadow!=="none")window.depot=true}).observe(document.body,{attributes:true,subtree:true});true')
  await ab('drag','[data-noeud=chapeau] p','main h1')
  await ab('wait','300')
  assert.equal(await ab('eval','!!window.depot'),'true')
  const apres=await ordre()
  console.log('Repère vu, ordre après dépôt',apres)
  assert.deepEqual(apres,[avant[0],avant[2],avant[1],...avant.slice(3)])
  await ab('focus','[data-structure=chapeau]')
  await ab('press','Alt+ArrowDown')
  await ab('wait','300')
  assert.deepEqual(await ordre(),avant)
  console.log('Ordre initial retrouvé au clavier.')
})
