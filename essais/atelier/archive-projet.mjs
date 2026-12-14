import {essai} from './local.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const env={A2UI_DOSSIER:await mkdtemp(join(tmpdir(),'shape-archive-'))}
await essai(async({appel,client})=>{
  await appel('creer_surface',{composants:suivi})
  assert.equal((await client.callTool({name:'reinitialiser_projet',arguments:{revision:0,action:'nouveau',confirmer:false}})).isError,true)
  assert.deepEqual((await appel('lire_surface')).components,suivi)
  await appel('reinitialiser_projet',{revision:0,action:'nouveau',confirmer:true})
},env)
await essai(async({appel})=>{
  const p=await appel('lire_projet')
  assert.equal(p.archives.length,1)
  await appel('reinitialiser_projet',{action:'archive',archive:p.archives[0].id,revision:p.revision,confirmer:true})
  assert.deepEqual((await appel('lire_surface')).components,suivi)
  await appel('retoucher',{id:'titre',proprietes:{texte:'Titre modifié'}})
  const apres=await appel('lire_projet')
  assert.equal(apres.annulable,false)
  await appel('historique_plan',{sens:'annuler',revision:apres.revision},true)
  assert.equal((await appel('lire_surface')).components.find(c=>c.id==='titre').texte,'Titre modifié')
  console.log('Confirmation obligatoire, réouverture depuis le disque et protection des modifications suivantes vérifiées.')
},env)
