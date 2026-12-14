import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import plan from '../../examples/forma.json' with {type:'json'}
import {verify} from '../../agent-cli.mjs'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
await essai(async({appel,url,ab})=>{
  await assert.rejects(verify(appel),/did not create/)
  await appel('valider_plan',{...plan,liens:plan.liens.slice(1)})
  await assert.rejects(verify(appel),/Unlinked/)
  await appel('valider_plan',{pages:[],liens:plan.liens,revision:1})
  assert.equal(await verify(appel),'artwork')
  const shot=async n=>{
    await ab('wait','550')
    if(process.env.SHAPE_MEDIA){
      await ab('screenshot',process.env.SHAPE_MEDIA+'/'+n+'.png')
      console.log(n,await ab('eval',`[...document.querySelectorAll('main button,main input,main h1')].map(e=>{let r=e.getBoundingClientRect();return [e.innerText.slice(0,10),Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]}).flat().join(' ')`))
    }
  }
  await ab('open',url+'/?voix&duo&surface=artwork&lang=en')
  await ab('set','viewport','400','800')
  await ab('wait','.prise')
  await ab('wait','850')
  for(const action of ['couper_micro','Pages'])await appel('commander_telecommande',{surfaceId:'artwork',action})
  await shot('panel')
  await ab('tab','new',url+'/?editeur&duo&surface=artwork&lang=en')
  await ab('set','viewport','1120','740')
  await ab('wait','main canvas')
  await shot('art')
  await ab('click','.print-options button:nth-child(2)')
  await shot('picked')
  const next=async n=>{
    await ab('click','[data-noeud=action_0] button')
    await shot(n)
    await ab('tab','t1')
    await shot(n+'Panel')
    await ab('tab','t2')
  }
  await next('type')
  await ab('fill','.print-options label:first-child input','Golden hour')
  await shot('typed')
  await next('color')
  await ab('click','.print-options button:nth-child(3)')
  await shot('night')
  await next('export')
  assert.match(await ab('get','attr','canvas','aria-label'),/Golden hour.*Wheat/)
  assert.match(await ab('get','text','.print-options'),/Midnight/)
  const path=(process.env.SHAPE_MEDIA||tmpdir())+'/forma-'+process.pid+'.png'
  await ab('download','.print-options button',path)
  const data=await readFile(path)
  const hash=await ab('eval',`(async()=>{
    const blob=await new Promise(ok=>document.querySelector("canvas").toBlob(ok))
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())))
  })()`)
  assert.deepEqual([...createHash('sha256').update(data).digest()],JSON.parse(hash))
  assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[1200,1600])
  console.log(path)
  await next('returned')
  assert.equal((await appel('lire_projet')).active,'artwork')
  await ab('tab','t1')
  await ab('click','.onglets button:nth-child(2)')
  await shot('tools')
  await ab('tab','t2')
  await ab('click','main h1')
  await shot('selected')
  await ab('tab','t1')
  await shot('props')
  await ab('click','.onglets button:first-child')
  await shot('conversation')
  await ab('click','.ajouter')
  await shot('addnew')
},{},true)
