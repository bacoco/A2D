import {essai} from './local.mjs'
import assert from 'node:assert/strict'

await essai(async({creer,ab,url})=>{
  await creer()
  await ab('open',url+'/?voix&duo')
  await ab('wait','.prise')
  await ab('eval','document.fonts.ready.then(()=>true)')
  const mesurer=async()=>JSON.parse(await ab('eval',`(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const {x,y,width,height}=rect('.prise'),champ=rect('textarea'),envoi=rect('.conversation form button')
    return {micro:[x,y,width,height],saisie:champ.width>0&&champ.top>=0&&champ.bottom<=innerHeight&&envoi.width>0&&envoi.bottom<=innerHeight}
  })()`))
  for(const [w,h] of [[400,708],[400,777],[320,380],[560,310],[380,620],[280,460]]){
    await ab('set','viewport',String(w),String(h))
    const avant=await mesurer()
    console.log(w,h,avant)
    assert.ok(avant.saisie)
    if(w===400)assert.equal(avant.micro[2],314)
    await ab('fill','textarea','Mon brouillon')
    await ab('click','.discussion')
    assert.deepEqual(await mesurer(),avant)
    await ab('click','.discussion')
    assert.deepEqual(await mesurer(),avant)
    assert.equal(await ab('get','value','textarea'),'Mon brouillon')
  }
  await ab('set','viewport','400','708')
  await ab('click','.discussion')
  await ab('click','.conversation input')
  await ab('click','.discussion')
  assert.equal(await ab('is','visible','.conversation input'),'true')
  await ab('click','.conversation input')
  assert.equal(await ab('is','visible','.conversation input'),'false')
  await ab('click','.conversation form button')
  await ab('wait','.assistant')
  assert.match(await ab('get','text','.assistant'),/Accès au modèle non configuré/)
  assert.equal(await ab('is','visible','textarea'),'true')
  console.log('Envoi depuis la saisie seule et réponse visible, serveur sans clé.')
},{},true)
