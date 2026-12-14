import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {generate} from '../../examples/from-prompt.mjs'
const prompt='Create a four-page art guide in English. Home is called Art in Motion and shows the Great Wave. Link to The Great Wave by Hokusai and Wheat Field with Cypresses by Van Gogh. Show each artwork on its page with two short observations. Link both to Compare with both images, then back home.'
const dir=process.env.SHAPE_MEDIA
if(dir)await mkdir(dir,{recursive:true})
await essai(async({appel,llm,url,ab})=>{
  const shot=async n=>{await ab('wait','550');if(dir)await ab('screenshot',dir+'/'+n+'.png');console.log(n)}
  await ab('open',url+'/?voix&duo&surface=studio&lang=en')
  await ab('set','viewport','400','800')
  await ab('wait','.permanente')
  await ab('wait','800')
  const remote=(action,valeur)=>appel('commander_telecommande',{surfaceId:'studio',action,valeur})
  await remote('couper_micro')
  const call=async(name,args)=>{
    const data=name==='preparer_plan'?process.env.PLAN?JSON.parse(await readFile(process.env.PLAN,'utf8')):await llm(name,args):await appel(name,args)
    if(name==='preparer_plan'){
      console.log(JSON.stringify(data))
      if(dir)await writeFile(dir+'/plan.json',JSON.stringify(data,null,2))
    }
    return data
  }
  const r=await generate(call,prompt)
  assert.equal(r.pages.length,4)
  for(const [a,b] of [[0,1],[0,2],[1,3],[2,3],[3,0]]){
    assert.ok(r.liens.some(l=>l.source===r.pages[a].id&&l.destination===r.pages[b].id))
  }
  await remote('Pages')
  await shot('pages')
  await ab('tab','new',url+'/?editeur&duo&surface='+r.pages[0].id)
  await ab('set','viewport','1120','740')
  await ab('wait','main h1')
  await shot('home')
  for(const [w,h] of [[390,844],[1440,900],[1120,740]]){
    await ab('set','viewport',String(w),String(h))
    await shot('home-'+w)
    assert.equal(await ab('eval','document.documentElement.scrollWidth<=innerWidth'),'true')
  }
  const jump=async(index,n)=>{
    await ab('click','[data-noeud=action_'+index+'] button')
    await shot(n)
    await ab('tab','t1')
    await shot(n+'-remote')
    await ab('tab','t2')
  }
  await jump(0,'first')
  await jump(0,'compare')
  await jump(0,'return')
  await jump(1,'second')
  assert.equal((await appel('lire_projet')).active,r.pages[2].id)
  if(!process.env.PLAN||process.env.EDIT){
    await ab('tab','t1')
    await ab('click','.onglets button:first-child')
    const title='A sky in motion'
    await ab('fill','.conversation textarea','Change the heading to “'+title+'”.')
    await shot('edit')
    await ab('press','Enter')
    await shot('wait')
    await ab('tab','t2')
    await ab('wait','--timeout','90000','--text',title)
    await shot('changed')
    assert.equal(await ab('get','text','main h1'),title)
    await remote('Pages')
  }
  await jump(0,'end')
  assert.equal((await appel('lire_projet')).active,r.pages[3].id)
  await ab('open',url+'/?carte&duo&lang=en&surface='+r.pages[3].id)
  await ab('wait','.carte article')
  await shot('map')
},{ALBERT_API_KEY:process.env.ALBERT_API_KEY,A2UI_VISION:'0'},true)
