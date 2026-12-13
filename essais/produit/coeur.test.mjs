import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Coeur} from '../../packages/coeur/index.mjs'
import doc from '../etape-0/jonction/sorties/catalogue.json' with {type:'json'}
const composants=[{id:'root',component:'Page',enfants:['a','b','g']},{id:'a',component:'Texte',texte:'A'},
  {id:'b',component:'Texte',texte:'B'},{id:'g',component:'Grille',enfants:['c']},{id:'c',component:'Colonne',largeur:12,enfants:[]}]
test('Démonstration du cœur, refus atomique, déplacement, retrait et retour',()=>{
  const coeur=new Coeur(doc)
  const flux=[]
  coeur.ecouter(m=>flux.push(m))
  const faire=(op,args={})=>coeur.appliquer(op,{surfaceId:'s',...args})
  assert.deepEqual(faire('valider',{composants}),{valide:true})
  assert.equal(flux.length,0)
  faire('creer_surface',{composants})
  const lire=id=>coeur.lire('s',id).components[0]
  assert.deepEqual(lire('root'),composants[0])
  const r=faire('retoucher',{id:'a',proprietes:{texte:'C'}})
  assert.equal(lire('a').texte,'C')
  assert.deepEqual(r.messages[0].updateComponents.components,[lire('a')])
  assert.deepEqual(lire('b'),composants[2])
  assert.throws(()=>faire('modifier_composants',{composants:[composants[1],{...composants[2],texte:42}]}),e=>e.erreur.composantId==='b')
  assert.equal(lire('a').texte,'C')
  assert.equal(flux.length,2)
  assert.throws(()=>faire('deplacer_composant',{id:'g',parent:'c',position:0}))
  faire('deplacer_composant',{id:'b',parent:'c',position:0})
  assert.deepEqual(lire('c').enfants,['b'])
  assert.deepEqual(lire('root').enfants,['a','g'])
  faire('retirer_composant',{id:'g'})
  assert.deepEqual(coeur.lire('s').components.map(c=>c.id),['root','a'])
  faire('annuler')
  assert.deepEqual(lire('c').enfants,['b'])
  faire('modifier_donnees',{donnees:{nom:'Ada'}})
  assert.equal(coeur.lire('s').dataModel.nom,'Ada')
  faire('annuler')
  assert.deepEqual(coeur.lire('s').dataModel,{})
  const bilan=faire('modifier_composants',{cible:'a',composants:[composants[1],{...composants[2],texte:'D'}]})
  assert.deepEqual(bilan.horsCible,['b'])
  assert.equal(lire('b').texte,'D')
  faire('annuler',{id:'b'})
  assert.equal(lire('b').texte,'B')
  assert.equal(lire('a').texte,'A')
  assert.equal(flux.length,9)
  console.log(JSON.stringify(coeur.versions('s')))
})
test('Référence cassée et entrées démesurées',()=>{
  const d=structuredClone(doc)
  d.components.Page.allOf[0].$ref='#/components/Absent'
  assert.throws(()=>new Coeur(d),/Référence/)
  assert.throws(()=>new Coeur(doc).appliquer('valider',{texte:'x'.repeat(262145)}),/Limite/)
})
test('Deux annulations consécutives et aucune version fictive',()=>{
  const coeur=new Coeur(doc)
  const surfaceId='s'
  coeur.appliquer('creer_surface',{surfaceId,composants})
  const modifier=texte=>coeur.appliquer('retoucher',{surfaceId,id:'a',proprietes:{texte}})
  modifier('B')
  modifier('C')
  assert.equal(modifier('C').numero,3)
  for(const texte of ['B','A']){
    coeur.appliquer('annuler',{surfaceId})
    assert.equal(coeur.lire('s','a').components[0].texte,texte)
  }
  assert.throws(()=>coeur.appliquer('annuler',{surfaceId}))
})
