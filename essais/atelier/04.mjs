import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({appel,creer,ab,url})=>{
  await creer()
  await ab('open',url+'/?editeur')
  await ab('wait','main h1')
  for(const n of [2,3,1]){
    await ab('click','.fenetres button:nth-child('+n+')')
    await ab('wait','450')
    console.log(await ab('tab','list'))
    await ab('tab','t1')
  }
  await ab('tab','t2')
  await ab('wait','.conversation textarea')
  await ab('tab','close')
  await ab('tab','t3')
  await ab('wait','.micro')
  await appel('retoucher',{id:'titre',proprietes:{texte:'Ensemble'}})
  for(const id of ['t1','t4']){
    await ab('tab',id)
    await ab('wait','--text','Ensemble')
    assert.equal(await ab('get','text','main h1'),'Ensemble')
  }
  console.log('Discussion fermée, deux écrans actualisés.')
},{},true)
