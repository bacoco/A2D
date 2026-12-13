import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({ab,url,creer})=>{
  await creer()
  await ab('open',url+'/?voix&duo')
  await ab('wait','.prise')
  for(const [w,h] of [[193,400],[240,360],[320,440],[400,708],[600,350]]){
    await ab('set','viewport',String(w),String(h))
    await ab('wait','450')
    const bilan=JSON.parse(await ab('eval',`(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const boutons=['.audio summary','.prise','.discussion','.conversation textarea','.envoi','.ajouter']
      const micro=rect('.prise')
      return {largeur:document.documentElement.scrollWidth,micro:micro.width,
        centre:Math.round(micro.x+micro.width/2),etat:rect('.signal').width,
        visibles:boutons.every(s=>{const r=rect(s);return r.width>=38&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}),
        aide:!!document.querySelector('.micro>p:not([role=alert])')}
    })()`))
    console.log(w,h,bilan)
    assert.equal(bilan.largeur,w)
    assert.ok(Math.abs(bilan.centre-w/2)<=1)
    assert.ok(bilan.etat<=1&&!bilan.aide&&bilan.visibles)
    await ab('click','.audio summary')
    assert.equal(await ab('eval',`(()=>{
      const s=document.querySelector('.source select'),r=s.getBoundingClientRect()
      return r.width>=38&&r.left>=0&&r.right<=innerWidth&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===s
    })()`),'true')
    await ab('click','.audio summary')
    if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/essais/atelier/micro-'+w+'.png')
  }
}, {},true)
