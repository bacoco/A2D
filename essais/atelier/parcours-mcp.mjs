import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {accueil,nouvellePage} from '../../catalogues/dsfr/page.mjs'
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
  const ecran=async()=> (await appel('lire_canevas')).pages.find(p=>p.id==='suite')
  const {intervention,jeton}=await appel('commencer_intervention',{
    surfaceId:'suite',id:'action_0',champ:'libelle',auteur:'Atelier',version:(await ecran()).version
  })
  assert.equal((await ecran()).enCours.length,1)
  const vide=await reset('vider',suite.revision,{surfaceId:'suite'})
  assert.deepEqual(vide.liens,[lien])
  assert.deepEqual((await ecran()).enCours,[])
  await appel('publier_intervention',{surfaceId:'suite',intervention,jeton,texte:'Périmé'},true)
  // Vider conserve le cadre de la page, y compris les éléments communs du catalogue.
  assert.deepEqual((await appel('lire_surface',{surfaceId:'suite'})).components,nouvellePage({}))
  const neuf=await reset('nouveau',vide.revision)
  assert.equal(neuf.pages.length,1)
  assert.deepEqual((await appel('lire_surface')).components,accueil)
  assert.equal(await ecran(),undefined)
  const restaure=await reset('archive',neuf.revision,{archive:neuf.archives[0].id})
  assert.deepEqual(restaure.liens,[lien])
  assert.deepEqual((await ecran()).enCours,[])
  assert.deepEqual((await appel('lire_surface',{surfaceId:'suite'})).components,nouvellePage({}))
  await reset('template',restaure.revision)
  assert.deepEqual((await appel('lire_surface')).components,suivi)
  console.log('MCP · plan groupé, annulation, rétablissement, intervention périmée, page vide, accueil, archive et modèle OK')
})
