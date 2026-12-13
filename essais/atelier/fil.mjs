import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
import {wcagContrast} from 'culori'

await essai(async({appel,ab,url})=>{
  const pause=()=>ab('wait','450')
  const photo=nom=>ab('screenshot','/tmp/proto-'+nom+'.png')
  await appel('creer_surface',{composants:suivi})
  await appel('modifier_theme',{surfaceId:undefined,palette:'twitter',aspect:'dark'})
  await ab('open',url+'/?editeur&duo&surface=ecran')
  await ab('wait','main h1')
  await ab('set','viewport','1080','800')
  await ab('tab','new',url+'/?voix&duo&surface=ecran&discussion')
  await ab('set','viewport','400','740')
  await ab('wait','.conversation textarea')
  await pause()
  const envoyer=async texte=>{
    await ab('fill','.conversation textarea',texte)
    await ab('press','Enter')
    await pause()
    console.log(await ab('get','text','.conversation section'))
  }
  await envoyer('Rajoute un bouton mode nuit et jour')
  assert.match(await ab('get','text','.conversation section'),/Où/)
  await ab('reload')
  await ab('wait','.conversation textarea')
  await pause()
  await envoyer('rajoute le bouton en haut à droite')
  assert.equal((await appel('lire_surface')).components.filter(c=>c.mode==='jourNuit').length,1)
  assert.equal(await ab('eval',`document.querySelector('.conversation p:last-child').getBoundingClientRect().bottom<=document.querySelector('.permanente').getBoundingClientRect().top`),'true')
  await photo('fil')
  await ab('scrollintoview','.pli .nouvelle')
  await ab('click','.pli .nouvelle')
  assert.equal(await ab('eval','JSON.parse(sessionStorage["a2d:discussion:ecran"]).debut'),'4')
  await ab('click','.discussion')
  await pause()
  await photo('creme')
  await ab('tab','t1')
  await pause()
  for(const mode of ['jour','nuit']){
    const bouton='[title="Passer en mode '+mode+'"]'
    await ab('wait',bouton)
    assert.equal(await ab('eval',`(()=>{const r=document.querySelector('${bouton}').getBoundingClientRect();return r.top<60&&r.right>innerWidth-80})()`),'true')
    await photo('vers-'+mode)
    const couleurs=JSON.parse(await ab('eval',`[...document.querySelectorAll('.fr-breadcrumb a,.fr-hint-text,.fr-stepper__state,.fr-callout__title,.fr-callout__text,main .fr-btn')].map(e=>{
      let p=e
      while(p.parentElement&&getComputedStyle(p).backgroundColor==='rgba(0, 0, 0, 0)')p=p.parentElement
      return [e.className,getComputedStyle(e).color,getComputedStyle(p).backgroundColor]
    })`))
    console.log(mode,couleurs)
    assert.ok(couleurs.length>=4)
    for(const [nom,fg,bg] of couleurs)assert.ok(wcagContrast(fg,bg)>=4.5,nom)
    await ab('click',bouton)
    await pause()
  }
  await ab('wait','[title="Passer en mode jour"]')
},{},true)
