import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

await essai(async({ab,url,appel,trace})=>{
  await appel('creer_surface',{composants:suivi,donnees:{}})
  const taille=async(w,h,selecteur)=>{
    await ab('set','viewport',String(w),String(h))
    await ab('wait','220')
    const r=JSON.parse(await ab('eval',`(()=>{
      const e=document.querySelector('${selecteur}'),b=e.getBoundingClientRect()
      return [document.documentElement.scrollWidth-innerWidth,b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight]
    })()`))
    console.log(w,h,selecteur,'débordement horizontal, commande dans la fenêtre',r)
    assert.deepEqual(r,[0,true])
    if(process.env.IMAGES)await ab('screenshot','/tmp/atelier-'+w+'-'+h+'.png')
  }
  await ab('open',url+'/?voix&duo')
  await ab('wait','.prise')
  for(const [w,h] of [[320,380],[560,310],[380,620],[280,460]])await taille(w,h,'.discussion')
  await ab('eval',`navigator.mediaDevices.enumerateDevices=async()=>[{kind:'audioinput',label:'Entrée de test',deviceId:'test'}]
    navigator.mediaDevices.getUserMedia=async()=>{await new Promise(r=>setTimeout(r,700));return window.flux=new AudioContext().createMediaStreamDestination().stream}
    navigator.mediaDevices.dispatchEvent(new Event('devicechange'));true`)
  await ab('wait','200')
  await ab('select','.entree','test')
  await ab('click','.veille')
  await ab('wait','--text','Ouverture')
  assert.equal(await ab('is','enabled','.prise'),'false')
  await ab('wait','.veille[aria-pressed=true]')
  assert.equal(await ab('eval','window.flux.active'),'true')
  await ab('click','.veille')
  assert.equal(await ab('eval','window.flux.active'),'false')
  assert.doesNotMatch(trace.join(''),/demarrer_prise|ajouter_audio/)
  console.log('Micro simulé lent, appui bloqué pendant la préparation, coupure sans envoi.')
  await ab('reload')
  await ab('wait','.prise')
  await ab('eval',`navigator.mediaDevices.enumerateDevices=async()=>[{kind:'audioinput',label:'Entrée de test',deviceId:'test'}]
    navigator.mediaDevices.dispatchEvent(new Event('devicechange'));true`)
  await ab('wait','250')
  assert.equal(await ab('get','value','.entree'),'test')
  console.log('Entrée choisie retrouvée.')
  await ab('open',url+'/?editeur&duo')
  await ab('wait','main h1')
  for(const [w,h] of [[800,620],[520,540],[380,550]])await taille(w,h,'[aria-label=Propriétés]')
  await ab('click','[aria-label=Propriétés]')
  await taille(380,540,'.inspecteur h2')
  await ab('click','[aria-label=Propriétés]')
  await ab('click','main h1')
  await ab('wait','300')
  assert.equal((await appel('lire_contexte')).selection[0].id,'titre')
},{A2UI_TRACE:'1'},true)
