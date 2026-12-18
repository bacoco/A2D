import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ancrage} from '../../packages/export/ancrage.mjs'
import {commentaires,etatAncre} from '../../packages/mcp/commentaires.mjs'

function atelier(){
  const bouton={id:'bouton',component:'Bouton',libelle:'Choisir une séance',action:{event:{name:'go'}}}
  const initial={surfaceId:'home',components:[{id:'root',component:'Page',enfants:['bouton','bloc']},bouton,{id:'bloc',component:'Titre',texte:'Accueil'}]}
  const second={surfaceId:'sessions',components:[{id:'root',component:'Page',enfants:['bouton']},bouton]}
  const versions=[{numero:1,origine:'o1',etat:initial}],journal=[['home',versions],['sessions',[{numero:1,origine:'o2',etat:second}]]]
  const liens=[{source:'home',element:'bouton',destination:'sessions'}]
  const o={coeur:{exporter:()=>({journal})},projet:{espace:'projet',liens}}
  const a=ancrage(initial,1,'o1',liens,'bouton'),outils={}
  commentaires((nom,schema,description,fn)=>outils[nom]=fn,o)
  const retour={format:'shape-commentaires/v1',projetId:'projet',instantane:'publication',revisionProjet:1,notes:[{id:'n1',texte:'Préciser que le choix est gratuit.',ancre:a}]}
  const version=(components)=>versions.push({numero:versions.at(-1).numero+1,origine:'o1',etat:{surfaceId:'home',components}})
  return {o,a,initial,bouton,outils,retour,version}
}

test('Commentaires importés exactement une fois, rattachement explicite et traitement indépendant',()=>{
  const {o,a,initial,bouton,outils,retour,version}=atelier()
  const importer=outils.importer_commentaires_partages,lire=outils.lire_commentaires_partages
  assert.equal(importer(retour).length,1);assert.equal(importer(retour).length,1)
  assert.equal(importer({...retour,notes:[{id:'n2',texte:'Ajouter une indication',ancre:a}]}).length,2)
  assert.throws(()=>importer({...retour,projetId:'autre'}),/autre projet/)
  assert.throws(()=>importer({...retour,notes:[{...retour.notes[0],texte:'différent'}]}),/différent/)
  assert.ok(lire().every(n=>n.etat==='retrouvé'))
  const deplace=[{...initial.components[0],enfants:['bloc','bouton']},bouton,initial.components[2]]
  version(deplace);assert.ok(lire().every(n=>n.etat==='déplacé'))
  outils.traiter_commentaire_partage({id:'n1',traite:true});assert.equal(lire()[0].traite,true)
  version([{...initial.components[0],enfants:['bloc']},initial.components[2]])
  assert.equal(lire()[0].etat,'introuvable');assert.equal(lire()[0].traite,true)
  version(deplace);assert.equal(lire()[0].etat,'à vérifier')
  const note=outils.rattacher_commentaire_partage({id:'n1',page:'sessions',composant:'bouton',version:1})[0]
  assert.equal(note.cible.page,'sessions');assert.equal(note.ancre.page,'home');assert.equal(note.texte,retour.notes[0].texte)
  assert.equal(o.projet.commentaires.length,2)
})
test('Même identifiant sur une autre page ou nouvelle destination : aucun rattachement silencieux',()=>{
  const {o,a,initial,bouton,version}=atelier()
  version([...initial.components,{...bouton,id:'copie'}]);assert.equal(etatAncre(o,a).cible.composant,'bouton')
  o.projet.liens=[{source:'home',element:'bouton',destination:'home'}]
  assert.equal(etatAncre(o,a).etat,'à vérifier')
})
