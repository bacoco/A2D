import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

await essai(async({ab,url,appel})=>{
  await appel('creer_surface',{composants:suivi})
  await ab('open',url+'/?editeur&duo')
  await ab('wait','main h1')
  const champ='.conversation textarea'
  const ouvrir=async()=>{
    await ab('click','.fenetres button')
    await ab('wait','250')
    await ab('tab','t2')
    await ab('wait',champ)
  }
  await ouvrir()
  await ab('set','viewport','400','708')
  await ab('focus',champ)
  await ab('press','Enter')
  assert.equal(await ab('get','count','.user'),'0')
  await ab('fill',champ,'fond')
  await ab('press','Shift+Enter')
  await ab('type',champ,'en jaune')
  assert.equal(await ab('get','value',champ),'fond\nen jaune')
  for(const mode of ['Montrer','Annoter']){
    await ab('click','.discussion')
    await ab('tab','t1')
    await ab('find','role','button','click','--name',mode,'--exact')
    await ab('click','main h1')
    await ouvrir()
    await ab('wait','1000')
    console.log(mode,await ab('eval','document.activeElement.tagName'),await ab('get','text','.conversation form small'))
    assert.equal(await ab('eval','document.activeElement.matches(".conversation textarea")'),'true')
    assert.equal(await ab('get','value',champ),'fond\nen jaune')
    assert.match(await ab('get','text','.conversation form small'),/titre/)
  }
  await ab('click','.discussion')
  await ab('mouse','move','36','128')
  await ab('mouse','down')
  await ab('mouse','up')
  assert.equal(await ab('eval','document.activeElement.matches(".conversation textarea")'),'true')
  console.log('Clic dans la télécommande, curseur dans la saisie. Entrée à vide sans envoi.')
  await ab('press','Enter')
  await ab('wait','--timeout','4000','.assistant')
  assert.equal(await ab('get','count','.user'),'1')
  assert.equal(await ab('eval','document.querySelector(".user").textContent==="fond\\nen jaune"'),'true')
  assert.match(await ab('get','text','.assistant'),/non configuré/)
  console.log('Entrée envoie une fois, Maj + Entrée conserve le saut de ligne. Refus du serveur sans clé reçu.')
}, {},true)
