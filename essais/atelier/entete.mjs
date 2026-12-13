import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
await essai(async({ab,url,appel})=>{
  const composants=structuredClone(suivi)
  composants[0].enfants.unshift('haut')
  composants.push({id:'haut',component:'Entete',titre:'Démarches'})
  await appel('creer_surface',{composants})
  const ajout={operation:'ajouter_composant',component:'ParametresAffichage',proprietes:{mode:'jourNuit'}}
  await appel('proposer_modifications',{version:1,operations:[{...ajout,parent:'depot'}]},true)
  const {proposition}=await appel('proposer_modifications',{version:1,operations:[ajout,
    {operation:'ajouter_composant',component:'Texte',proprietes:{texte:'Information complémentaire'}}]})
  await appel('appliquer_modifications',{version:1,proposition,indices:[0,1]})
  await ab('open',url+'/?editeur&duo')
  await ab('set','viewport','1280','1000')
  await ab('wait','nav.outils span')
  await ab('wait','350')
  await ab('find','role','button','click','--name','Utiliser','--exact')
  const bouton='.scene header button'
  await ab('wait',bouton)
  assert.equal(await ab('get','count',bouton),'1')
  assert.match(await ab('get','text','.scene header'),/Démarches/)
  const etat=()=>ab('eval',`[document.documentElement.dataset.frTheme,getComputedStyle(document.querySelector('.scene')).backgroundColor,
    getComputedStyle(document.querySelector('.scene header button'),'::before').maskImage!=='none',
    document.querySelector('.scene header button').getBoundingClientRect().left>innerWidth/2]`)
  for(const mode of ['light','dark']){
    await ab('wait','400')
    const r=JSON.parse(await etat())
    console.log(r)
    assert.equal(r[0],mode)
    assert.ok(r[2]&&r[3])
    if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/docs/captures/'+(mode==='light'?'jour':'nuit')+'.png')
    if(mode==='light'&&await ab('get','count','.scene header button[title*="jour"]')!=='0')throw Error('Libellé incorrect')
    await ab('click',bouton)
  }
  await ab('wait','400')
  assert.equal(JSON.parse(await etat())[0],'light')
  await appel('annuler_modifications',{version:2,proposition,indices:[0]})
  await ab('wait','500')
  assert.equal(await ab('get','count',bouton),'0')
  assert.match(await ab('get','text','main'),/Information complémentaire/)
  assert.equal((await appel('lire_surface')).components.length,composants.length+1)
  console.log('Ajouts sans identifiant dans un écran avec en-tête, annulation du seul bouton.')
})
