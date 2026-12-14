import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {joindreReferences,referencesValides} from '../../packages/chatbot/piece.mjs'
import {joindre} from '../../packages/llm/modele.mjs'
const live=process.argv.includes('--albert')
const fichiers=['wave','wheat'].map(n=>process.cwd()+'/catalogues/dsfr/public/assets/'+n+'.jpg')
const references=await Promise.all(fichiers.map(async(f,i)=>({numero:i+1,url:'data:image/jpeg;base64,'+await readFile(f,'base64')})))
assert.ok(referencesValides(references))
assert.ok(!referencesValides(references.toReversed()))
const m={content:'Inspect'}
joindreReferences(m,references,joindre)
for(const [i,p] of references.entries()){
  assert.ok(m.content[2*i+1].text.startsWith('Image '+p.numero+' '))
  assert.equal(m.content[2*i+2].image_url.url,p.url)
}
await essai(async({creer,ab,url,appel})=>{
  await creer()
  const send=refs=>fetch(url+'/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({surfaceId:'ecran',demande:'Compare',references:refs})})
  assert.equal((await send(references.toReversed())).status,400)
  await ab('open',url+'/?voix&duo&surface=ecran&lang=en')
  await ab('wait','.ajouter')
  await ab('wait','650')
  await appel('commander_telecommande',{action:'couper_micro'})
  await ab('set','viewport','400','800')
  assert.equal(await ab('is','enabled','.envoi'),'false')
  await ab('click','.ajouter')
  await ab('upload','.pieces input[type=file]',...fichiers)
  await ab('wait','.piece-jointe img')
  await ab('wait','400')
  assert.equal(await ab('get','count','.piece-jointe'),'2')
  const ask=live?'Name each artist in order as Image 1 and Image 2. Do not edit the page.':'Use the blues from Image 1 and the brushwork from Image 2.'
  await ab('fill','.conversation textarea',ask)
  await ab('screenshot','/tmp/shape-references.png')
  assert.deepEqual(JSON.parse(await ab('eval','Array.from(document.querySelectorAll(".piece-jointe img"),i=>[i.naturalWidth,i.naturalHeight])')).map(x=>x[0]),[600,599])
  await ab('press','Enter')
  await ab('wait','--timeout','120000','.assistant')
  const response=await ab('get','text','.assistant')
  console.log(response)
  if(live){
    assert.match(response,/Hokusai[\s\S]*Gogh/i)
    assert.equal(await ab('get','count','.piece-jointe'),'0')
    assert.equal(await ab('get','count','.user .miniature'),'2')
  }else{
    assert.equal(await ab('get','value','.conversation textarea'),ask)
    await ab('click','.piece-jointe:first-child button:last-child')
    assert.match(await ab('get','text','.piece-jointe'),/Image 2/)
  }
},{A2UI_VISION:'1',...(live?{ALBERT_API_KEY:process.env.ALBERT_API_KEY}:{})},true)
