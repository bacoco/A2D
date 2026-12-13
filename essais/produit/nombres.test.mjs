import {test} from 'node:test'
import assert from 'node:assert/strict'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'

test('Un nombre écrit entre guillemets par le modèle est converti selon le catalogue',()=>{
  const coeur=new Coeur(doc,controle)
  coeur.appliquer('creer_surface',{surfaceId:'n',composants:[{id:'root',component:'Page',enfants:[]}]})
  coeur.appliquer('ajouter_composant',{surfaceId:'n',parent:'root',id:'titre',component:'Titre',proprietes:{niveau:'2',texte:'12'}})
  coeur.appliquer('retoucher',{surfaceId:'n',id:'titre',proprietes:{niveau:'3'}})
  const t=coeur.lire('n').components.find(c=>c.id==='titre')
  assert.deepEqual([t.niveau,t.texte],[3,'12'])
})
