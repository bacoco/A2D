import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({creer,ab,url,trace,appel})=>{
  await creer()
  await ab('open',url+'/?voix&duo')
  await ab('wait','.prise')
  await ab('eval',`window.ouvertures=0;window.depart=[];window.arrets=0
    navigator.mediaDevices.getUserMedia=async()=>{
      ouvertures++
      await new Promise(r=>setTimeout(r,500))
      return window.flux=new AudioContext().createMediaStreamDestination().stream
    }
    const debut=MediaRecorder.prototype.start,fin=MediaRecorder.prototype.stop
    MediaRecorder.prototype.start=function(...args){depart.push(performance.now()-window.touche);return debut.apply(this,args)}
    MediaRecorder.prototype.stop=function(){arrets++;return fin.call(this)}
    document.addEventListener('keydown',()=>window.touche=performance.now(),true)
    const envoyer=window.fetch
    window.fetch=async(...args)=>{
      if(args[1]?.body?.includes('demarrer_prise'))await new Promise(r=>setTimeout(r,550))
      return envoyer(...args)
    };true`)
  assert.equal(await ab('get','count','.veille'),'1')
  await ab('click','.veille')
  await ab('wait','.veille[aria-pressed=true]')
  assert.equal(await ab('eval','flux.active&&depart.length===0'),'true')
  assert.doesNotMatch(trace.join(''),/demarrer_prise/)
  for(let i=1;i<=2;i++){
    await ab('focus','.prise')
    await ab('keydown',' ')
    const delai=Number(await ab('eval','depart.at(-1)'))
    assert.ok(delai>=0&&delai<200)
    await ab('wait','meter')
    await appel('commander_telecommande',{action:'abandonner'})
    await ab('keyup',' ')
    await ab('wait','--text','Prêt')
    assert.deepEqual(JSON.parse(await ab('eval','[ouvertures,depart.length,arrets,flux.active]')),[1,i,i,true])
    console.log('Micro simulé, appui',i,'délai local en ms',delai,'enregistreur arrêté, flux prêt.')
  }
  assert.doesNotMatch(trace.join(''),/ajouter_audio|apercu_audio|terminer_prise/)
  await ab('click','.veille')
  assert.equal(await ab('eval','flux.active'),'false')
  console.log('Deux appuis, une ouverture, aucun audio transmis après abandon. Coupure vérifiée.')
  await ab('click','.veille')
  await ab('wait','.veille[aria-pressed=true]')
  await ab('click','.discussion')
  for(let i=0;i<2;i++){
    await ab('eval',`var bouton=document.querySelector('.prise');bouton.focus()
      bouton.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));true`)
    await ab('wait','1000')
    await ab('eval','document.querySelector(".abandon").click();true')
    await ab('wait','500')
    assert.equal((await appel('lire_prise')).active,false)
    assert.doesNotMatch(trace.join(''),/ajouter_audio|apercu_audio|terminer_prise/)
  }
  console.log('Discussion ouverte, deux appuis clavier simulés puis abandon local, aucun audio transmis.')
  await ab('eval','window.canal=BroadcastChannel;window.BroadcastChannel=class{constructor(){throw Error()}};true')
  await ab('focus','.prise')
  await ab('keydown',' ')
  await ab('wait','900')
  await ab('keyup',' ')
  assert.equal(await ab('eval','arrets===depart.length'),'true')
  assert.equal((await appel('lire_prise')).active,false)
  await ab('eval','window.BroadcastChannel=window.canal;true')
  console.log('Panne de synchronisation simulée, enregistreur arrêté et prise libérée.')
  await ab('focus','.prise')
  await ab('keydown',' ')
  await ab('wait','meter')
  await ab('wait','850')
  assert.equal((await appel('lire_prise')).active,true)
  await ab('reload')
  await ab('wait','.prise')
  await ab('wait','500')
  assert.equal((await appel('lire_prise')).active,false)
  assert.doesNotMatch(trace.join(''),/ajouter_audio|terminer_prise/)
  console.log('Rechargement en pleine prise, abandon reçu par le MCP.')
},{A2UI_TRACE:'1'},true)
