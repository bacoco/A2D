import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import plan from '../../examples/gallery.json' with {type:'json'}

// Replay the scoped values from the gallery run against an existing palette.
await essai(async({appel,ab,url})=>{
  await appel('valider_plan',plan)
  const surfaceId=plan.pages[0].id
  await appel('piloter_page',{active:surfaceId,mode:'Utiliser'})
  await appel('modifier_theme',{surfaceId:undefined,palette:'nature',aspect:'light'})
  await ab('open',url+'/?editeur&duo&surface='+surfaceId)
  await ab('wait','main h1')
  await ab('wait','500')
  const styles=async()=>JSON.parse(await ab('eval','Array.from(document.querySelectorAll("main button"),b=>{const s=getComputedStyle(b);return [s.backgroundColor,s.borderRadius,s.boxShadow]})'))
  const before=await styles()
  assert.equal(before.length,2)
  const theme=await appel('modifier_theme',{surfaceId,id:'action_0',light:{primary:'#B33A1B',radius:'24px','shadow-sm':'0 4px 0 #7A2A13'}})
  assert.equal(theme.mode,'personnalise')
  await ab('wait','500')
  const after=await styles()
  assert.deepEqual(after[1],before[1])
  assert.deepEqual(after[0],['rgb(179, 58, 27)','24px','rgb(122, 42, 19) 0px 4px 0px 0px'])
  console.log({before,after})
})
