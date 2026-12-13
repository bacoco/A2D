import {dicter} from './dicter.mjs'
import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
const {ALBERT_API_KEY}=process.env
delete process.env.ALBERT_API_KEY
const sans=process.argv.includes('--texte')
const demande='Mets le bouton du mode nuit au même niveau que la ligne Accueil Mes démarches.'
await essai(async({ab,url,appel})=>{
  const composants=structuredClone(suivi)
  composants[0].enfants.push('reglage')
  composants.push({id:'reglage',component:'ParametresAffichage',mode:'jourNuit'})
  await appel('creer_surface',{composants})
  for(const alignerAvec of ['absent','principal','reglage'])
    await appel('retoucher',{id:'reglage',proprietes:{alignerAvec}},true)
  await appel('enregistrer_contexte',{version:1,revision:0,selection:[{id:'root'}]})
  await ab('open',url+'/?editeur&duo')
  await ab('set','viewport','1280','900')
  await ab('wait','main h1')
  const ecart=()=>ab('eval',`(()=>{
    const centre=s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top+r.height/2}
    return Math.abs(centre('[data-noeud="reglage"] button')-centre('[data-noeud="fil"] a'))
  })()`)
  console.log('Écart initial en pixels',await ecart())
  assert.ok(Number(await ecart())>10)
  if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/essais/atelier/avant-alignement.png')
  if(process.argv.includes('--voix')){
    const p=await dicter({ab,url,appel},demande)
    assert.equal(p.interpretation.vision,!sans)
  }else{
    await ab('tab','new',url+'/?chat')
    await ab('wait','textarea')
    await ab('fill','textarea',demande)
    await ab('click','.conversation form button')
    for(let i=0;i<100&&await ab('get','count','.conversation .assistant')==='0';i++)await ab('wait','1000')
    const bilan=await ab('get','text','.conversation .assistant')
    console.log(bilan)
    assert.ok(bilan.includes(sans?'Sans image':'Capture de la maquette'))
    if(!sans)assert.match(bilan,/Capture après modification/)
    await ab('tab','t1')
  }
  await ab('wait','500')
  console.log('Écart final en pixels',await ecart())
  assert.ok(Number(await ecart())<3)
  composants.at(-1).alignerAvec='fil'
  assert.deepEqual((await appel('lire_surface')).components,composants)
  assert.equal(await ab('get','count','[data-noeud="reglage"] button'),'1')
  if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/essais/atelier/apres-alignement.png')
},{ALBERT_API_KEY,A2UI_VISION:sans?'0':'auto'},true)
