import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {exemples,DONNEES} from '../../catalogues/dsfr/exemples.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'

test('Les exemples passent dans Node et chaque contrat figure sur la planche',()=>{
  const coeur=new Coeur(doc,controle)
  for(const [surfaceId,composants] of Object.entries(exemples)){
    coeur.appliquer('creer_surface',{surfaceId,composants,donnees:DONNEES})
    assert.equal(coeur.lire(surfaceId).components.length,composants.length)
  }
  assert.deepEqual(new Set(exemples.planche.map(c=>c.component)),new Set(Object.keys(doc.components)))
  assert.throws(()=>coeur.appliquer('valider',{surfaceId:'s',composants:[{id:'root',component:'Texte',texte:'Essai'}]}),/racine/)
})
test('Le code partagé ne nomme aucun composant ni classe du catalogue',()=>{
  const regle=new RegExp('(?:fr-[a-z]|@codegouvfr|\\b('+Object.keys(doc.components).join('|')+')\\b)')
  for(const f of readdirSync('packages',{recursive:true}).filter(f=>/\.[mt]?jsx?$|\.tsx?$/.test(f))){
    assert.doesNotMatch(readFileSync('packages/'+f,'utf8'),regle,f)
  }
})
test('Les règles des lots et leurs exemples sont vérifiés dans le cœur',()=>{
  const coeur=new Coeur(doc,controle)
  function valider(component,props){
    return coeur.appliquer('valider',{surfaceId:'controle',composants:[
      {id:'root',component:'Page',enfants:['c']},{id:'c',component,...props}
    ]})
  }
  assert.equal(valider('Curseur',{libelle:'Hauteur',min:0,max:10}).valide,true)
  assert.throws(()=>valider('Curseur',{libelle:'Hauteur',min:10,max:0}),/Bornes/)
  assert.throws(()=>valider('IndicateurEtapes',{titre:'Fin',etape:3,total:2}),/Étape/)
  assert.throws(()=>valider('Lien',{libelle:'Lire',lien:'javascript:void(0)'}),/Lien/)
  assert.throws(()=>valider('ContenuMedias',{source:'//exemple.invalid/a.svg',legende:'Test',alternative:''}),/Image/)
  const etats=Object.values(doc.components).map(c=>c.metadata.extensions.dsfr.etat)
  assert.equal(etats.filter(e=>e==='bêta').length,4)
  // Le bloc-marque DSFR est actif : plus aucun composant réservé.
  assert.equal(etats.filter(e=>e==='réservé').length,0)
  assert.equal(etats.length,60)
})
