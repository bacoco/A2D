import {essai} from './local.mjs'
import {DONNEES,exemples} from '../../catalogues/dsfr/exemples.mjs'
import assert from 'node:assert/strict'

await essai(async({appel})=>{
  const table=new Map(exemples.planche.map(c=>[c.id,c]))
  function decrire(id){
    const {component,id:_,...proprietes}=table.get(id)
    if(proprietes.enfants)proprietes.enfants=proprietes.enfants.map(decrire)
    return {component,proprietes}
  }
  const operations=table.get('root').enfants.map(id=>({operation:'ajouter_composant',...decrire(id)}))
  await appel('creer_surface',{composants:[{...table.get('root'),enfants:[]}],donnees:DONNEES})
  const saisie=JSON.parse(JSON.stringify(operations).replace('"component":"Accordeon"','"component":"Accordéon"'))
  assert.notDeepEqual(saisie,operations)
  const {proposition}=await appel('proposer_modifications',{version:1,operations:saisie})
  const indices=operations.map((_,i)=>i)
  await appel('appliquer_modifications',{version:1,proposition,indices})
  const {components}=await appel('lire_surface')
  assert.equal(components.length,table.size)
  table.clear()
  components.forEach(c=>table.set(c.id,c))
  assert.deepEqual(decrire('root').proprietes.enfants,operations.map(({operation,...c})=>c))
  console.log('Ajouts sans identifiants par MCP',components.length-1,'éléments,',new Set(components.slice(1).map(c=>c.component)).size,'types. Contenus et ordre relus.')
  await appel('annuler_modifications',{version:2,proposition,indices})
  assert.equal((await appel('lire_surface')).components.length,1)
  console.log('Annulation du lot vérifiée.')
})
