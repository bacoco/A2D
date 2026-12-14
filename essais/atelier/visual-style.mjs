import {essai} from './local.mjs'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import plan from '../../examples/gallery.json' with {type:'json'}
const dir=resolve(process.env.SHAPE_MEDIA||'/tmp/shape-style')
await mkdir(dir,{recursive:true})
const html=await readFile('examples/button-studies.html')
const studies=createServer((_,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end(html))
await new Promise(ok=>studies.listen(0,'127.0.0.1',ok))
try{
await essai(async({appel,ab,url})=>{
  const shot=async n=>{await ab('wait','450');await ab('screenshot',dir+'/'+n+'.png');console.log(n)}
  await ab('open','http://127.0.0.1:'+studies.address().port)
  for(const name of ['shape','depth'])await ab('screenshot','#'+name,dir+'/'+name+'.png')
  await appel('valider_plan',plan)
  const surfaceId=plan.pages[0].id
  await appel('piloter_page',{active:surfaceId,mode:'Utiliser'})
  const read=()=>appel('lire_surface',{surfaceId})
  const original=await read()
  await ab('open',url+'/?editeur&duo&surface='+surfaceId)
  await ab('set','viewport','1120','740')
  await ab('wait','main h1')
  const styles=async()=>JSON.parse(await ab('eval','Array.from(document.querySelectorAll("main button"),b=>{const s=getComputedStyle(b);return [s.backgroundColor,s.borderRadius,s.boxShadow]})'))
  await shot('before')
  const before=await styles()
  await ab('tab','new',url+'/?voix&duo&surface='+surfaceId+'&lang=en')
  await ab('set','viewport','400','800')
  await ab('wait','.ajouter')
  await ab('wait','750')
  await appel('commander_telecommande',{surfaceId,action:'couper_micro'})
  await shot('chat')
  await ab('click','.ajouter')
  await shot('menu')
  await ab('upload','.pieces input[type=file]',dir+'/shape.png',dir+'/depth.png')
  await ab('wait','.piece-jointe')
  await shot('attached')
  const prompt='Style only The Great Wave button. Use the color and shape from Image 1 and the raised shadow from Image 2. Keep the rest unchanged.'
  await ab('fill','.conversation textarea',prompt)
  await shot('ask')
  await ab('press','Enter')
  await shot('wait-style')
  await ab('wait','--timeout','125000','.assistant')
  await shot('answer')
  console.log(await ab('get','text','.assistant'))
  console.log(JSON.stringify(await appel('lire_theme')))
  await ab('tab','t1')
  await shot('after')
  const after=await styles()
  console.log({before,after})
  assert.deepEqual(await read(),original)
  assert.deepEqual(after[1],before[1])
  for(let i=0;i<3;i++)assert.notEqual(before[0][i],after[0][i])
  await ab('click','[data-noeud=action_0] button')
  await ab('wait','--text',plan.pages[1].nom)
  await shot('clicked')
  assert.equal((await appel('lire_projet')).active,plan.pages[1].id)
},{ALBERT_API_KEY:process.env.ALBERT_API_KEY,A2UI_VISION:'1'},true)
}finally{studies.close()}
