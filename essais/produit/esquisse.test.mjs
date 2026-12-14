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
