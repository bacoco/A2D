import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decrireFormes} from '../../packages/editeur/esquisse.mjs'

test('Chaque phrase de l’esquisse va à la forme commencée avant elle, jusqu’à l’appui suivant',()=>{
  const formes=[{numero:1,debut:1000},{numero:2,debut:5000},{numero:3,debut:9000}]
  const segments=[{texte:' L’en-tête. ',debut:500},{texte:'Avec le logo.',debut:3500},{texte:'Un champ de recherche.',debut:5200},{texte:'Un bouton.',debut:9500},{texte:'En bas à droite.',debut:12000}]
  assert.equal(decrireFormes(formes,segments),'Forme 1 : L’en-tête. Avec le logo.\nForme 2 : Un champ de recherche.\nForme 3 : Un bouton. En bas à droite.')
  assert.equal(decrireFormes([{numero:1,debut:100}],[]),'Forme 1 : (rien dit)')
  assert.equal(decrireFormes([],segments.slice(0,2)),'L’en-tête. Avec le logo.')
})

test('Réinitialiser retire uniquement les traits et commentaires du dessin courant, avec sa révision',async()=>{
  const {effacerEsquisse}=await import('../../packages/editeur/esquisse.mjs')
  const ancien={version:1,forme:'Dessin',fil:['à conserver']},annotation={version:2,forme:'Objet'}
  const dessin={version:2,forme:'Rectangle',fil:['à effacer']}
  const contexte={revision:8,version:2,dessins:[ancien,dessin,annotation],remarques:{titre:'à conserver'}}
  const appels=[]
  await effacerEsquisse('page',contexte,async (nom,args)=>appels.push([nom,args]))
  assert.deepEqual(appels,[['enregistrer_contexte',{surfaceId:'page',version:2,revision:8,selection:[],dessins:[ancien,annotation]}]])
  assert.equal(contexte.dessins.length,3)
})

test('Une révision périmée ne déclenche aucun nouvel essai qui écraserait un dessin plus récent',async()=>{
  const {effacerEsquisse}=await import('../../packages/editeur/esquisse.mjs')
  let essais=0
  await assert.rejects(effacerEsquisse('page',{revision:2,version:1,dessins:[]},async()=>{essais++;throw Error('Contexte périmé')}),/périmé/)
  assert.equal(essais,1)
})
