import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import plan from '../../examples/gallery.json' with {type:'json'}
await essai(async({appel,url,ab})=>{
  await appel('valider_plan',plan)
  await appel('piloter_page',{active:'home',mode:'Utiliser'})
  await ab('open',url+'/?voix&duo&surface=home&lang=en')
  await ab('set','viewport','400','708')
  await ab('wait','.prise')
  await ab('wait','850')
  await appel('commander_telecommande',{surfaceId:'home',action:'couper_micro'})
  await ab('find','role','button','click','--name','Pages')
  await ab('eval','Array.from(document.querySelectorAll(".pages button")).find(b=>b.innerText.includes("Complete flow")).click()')
  await ab('wait','400')
  assert.match(await ab('get','text','body'),/Tous les boutons|All buttons/)
  await ab('click','.onglets button:first-child')
  await ab('wait','400')
  const capture=async n=>{if(process.env.SHAPE_MEDIA)await ab('screenshot',process.env.SHAPE_MEDIA+'/'+n+'.png')}
  await capture('chat')
  const mesure=async()=>JSON.parse(await ab('eval',`(()=>{
    const r=s=>document.querySelector(s).getBoundingClientRect()
    return {send:r('.envoi').bottom,bar:r('.permanente').top,alert:!!document.querySelector('.defilement>.erreur')}
  })()`))
  const chat=await mesure()
  console.log(chat)
  for(const [w,h] of [[400,708],[320,568],[280,460]]){
    await ab('set','viewport',String(w),String(h))
    await ab('click','.ajouter')
    await ab('wait','250')
    await capture('add'+w)
    const m=JSON.parse(await ab('eval',`(()=>{
      const r=s=>document.querySelector(s).getBoundingClientRect(),menu=r('.menu-pieces')
      return {width:menu.width,height:menu.height,top:menu.top,dock:r('.permanente').top,bottom:menu.bottom,visible:[...document.querySelectorAll('.menu-pieces button')].every(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        return b.contains(document.elementFromPoint(x+width/2,y+height/2))
      })}
    })()`))
    console.log(w,m)
    assert.ok(m.width<=216&&m.height<=180&&m.top>=0&&m.bottom<=m.dock&&m.visible)
    await ab('press','Escape')
    assert.equal(await ab('get','count','.menu-pieces'),'0')
  }
  assert.ok(!chat.alert&&chat.send<=chat.bar)
},{},true)
