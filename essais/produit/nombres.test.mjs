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
  // Une page créée ou remplacée d'un coup suit la même règle.
  coeur.appliquer('creer_surface',{surfaceId:'m',composants:[{id:'root',component:'Page',enfants:['t']},{id:'t',component:'Titre',niveau:'1',texte:'7'}]})
  assert.deepEqual(['m'].map(n=>coeur.lire(n).components.find(c=>c.id==='t')).map(c=>[c.niveau,c.texte])[0],[1,'7'])
  coeur.appliquer('modifier_composants',{surfaceId:'m',composants:[{id:'t',component:'Titre',niveau:'2',texte:'Mes demandes'}]})
  assert.equal(coeur.lire('m').components.find(c=>c.id==='t').niveau,2)
})
