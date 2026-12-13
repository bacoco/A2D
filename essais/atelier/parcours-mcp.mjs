import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
await essai(async({appel})=>{
  await appel('creer_surface',{composants:suivi})
  const lien={source:'ecran',element:'valider',destination:'suite'}
  const p=await appel('valider_plan',{pages:[{id:'suite',nom:'Suite',description:'Résumé',boutons:['Retour']}],liens:[lien],revision:0})
  assert.equal(p.annulable,true)
  const retour=await appel('historique_plan',{revision:p.revision,sens:'annuler'})
  assert.equal(retour.pages.length,1)
  const suite=await appel('historique_plan',{revision:retour.revision,sens:'retablir'})
  assert.deepEqual(suite.liens,[lien])
  const reset=(action,revision,args={})=>appel('reinitialiser_projet',{action,revision,confirmer:true,...args})
  const vide=await reset('vider',suite.revision,{surfaceId:'suite'})
  assert.deepEqual(vide.liens,[lien])
  assert.equal((await appel('lire_surface',{surfaceId:'suite'})).components.length,1)
  const neuf=await reset('nouveau',vide.revision)
  assert.equal(neuf.pages.length,1)
  assert.equal((await appel('lire_surface')).components.length,1)
  const restaure=await reset('archive',neuf.revision,{archive:neuf.archives[0].id})
  assert.deepEqual(restaure.liens,[lien])
  await reset('template',restaure.revision)
  assert.deepEqual((await appel('lire_surface')).components,suivi)
  console.log('MCP · plan groupé, annulation, rétablissement, page vide, archive et modèle OK')
})
