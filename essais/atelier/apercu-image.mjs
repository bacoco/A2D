import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
await essai(async({creer,ab,url})=>{
  await creer()
  const original=await readFile('essais/produit/planche.png')
  const image=await fetch(url+'/planche.png')
  assert.equal(image.headers.get('content-type'),'image/png')
  assert.deepEqual(Buffer.from(await image.arrayBuffer()),original)
  await ab('open',url+'/?voix&duo&surface=ecran')
  await ab('set','viewport','400','740')
  await ab('wait','.ajouter')
  await ab('click','.ajouter')
  await ab('click','.joindre-planche')
  async function fenetre(joindre){
    await ab('wait','400')
    const liste=await ab('tab','list')

    const id=liste.match(/\[(t\d+)\] Exemple du catalogue/)?.[1]
    assert.ok(id)
    await ab('tab',id)
    await ab('wait','.zone img')
    assert.equal(await ab('eval','document.querySelector(".zone img").naturalWidth'),'1440')
    assert.equal(await ab('eval','document.querySelector(".zone img").clientWidth>400'),'true')
    if(joindre)await ab('screenshot','/tmp/a2-grand.png')
    await ab('click','[aria-label="Agrandir"]')
    await ab('wait','100')
    assert.equal(await ab('eval','document.querySelector(".zone").scrollWidth>document.querySelector(".zone").clientWidth'),'true')
    await ab('click',joindre?'.joindre':'header button:last-child')
    await ab('tab','t1')
  }
  await fenetre(true)
  async function montrer(zone){
    await ab('click',zone+' .miniature')
    await fenetre(false)
  }
  await ab('wait','350')
  await ab('screenshot','/tmp/a2-piece.png')
  await montrer('.piece-jointe')
  await ab('fill','.conversation textarea','Utilise ces couleurs')
  await ab('press','Enter')
  await ab('wait','.assistant')
  assert.match(await ab('get','text','.user'),/Envoi non confirmé/)
  assert.equal(await ab('get','value','.conversation textarea'),'Utilise ces couleurs')
  assert.equal(await ab('get','count','.piece-jointe img'),'1')
  await montrer('.user')
  await ab('reload')
  await ab('wait','.discussion')
  await ab('click','.discussion')
  await montrer('.user')
  console.log('Aperçu PNG conforme, agrandissement, échec sans clé, brouillon et pièce conservés, exemple rouvert après rechargement.')
},{},true)
