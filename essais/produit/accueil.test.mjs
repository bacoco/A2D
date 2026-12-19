import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {navigable,nouvellePage,accueil} from '../../catalogues/dsfr/page.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

async function projetNeuf(t){
  const coeur=new Coeur(doc,controle)
  const client=await clientLocal({doc,coeur,exemples:{},navigable,nouvellePage,accueil,template:suivi})
  t.after(()=>client.close())
  const appel=async(name,args={})=>{
    const r=await client.callTool({name,arguments:args})
    if(r.isError)throw Error(r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  const nouveau=async()=>appel('reinitialiser_projet',{revision:(await appel('lire_projet')).revision,action:'nouveau',surfaceId:'maquette',confirmer:true})
  const page=(id,liens=[])=>({id,nom:id,description:'Contenu de '+id+'.',boutons:['Retour']})
  const valider=async(pages,liens=[])=>appel('valider_plan',{revision:(await appel('lire_projet')).revision,pages,liens})
  return {appel,nouveau,page,valider}
}

test('Un projet vide s’ouvre sur la page d’accueil, retirée à la première page créée et rendue par l’annulation',async t=>{
  const {appel,nouveau,page,valider}=await projetNeuf(t)
  const ouvert=await nouveau()
  assert.deepEqual(ouvert.pages,[{id:'maquette',nom:'Accueil'}])
  assert.equal((await appel('lire_projet')).archives.length,0)
  assert.equal((await appel('lire_surface',{surfaceId:'maquette'})).components.find(c=>c.id==='titre').texte,'Bienvenue dans Shape')
  const apres=await valider([page('contact')])
  assert.deepEqual(apres.pages.map(p=>p.id),['contact'])
  assert.equal(apres.active,'contact')
  const annule=await appel('historique_plan',{revision:apres.revision,sens:'annuler'})
  assert.deepEqual(annule.pages.map(p=>p.id),['maquette'])
})

test('La page d’accueil part même retouchée ; un lien vers elle devient un retour à la page précédente',async t=>{
  const {appel,nouveau,page,valider}=await projetNeuf(t)
  assert.equal((await nouveau()).accueil,'maquette')
  await appel('retoucher',{surfaceId:'maquette',id:'titre',proprietes:{texte:'Mon accueil'}})
  const contact=await valider([page('contact')])
  assert.deepEqual(contact.pages.map(p=>p.id),['contact'])
  assert.equal(contact.accueil,undefined)
  const second=await nouveau()
  assert.equal(second.archives.length,1)
  // Le nouveau projet reprend l’identifiant de la première page archivée.
  const lie=await valider([page('aide')],[{source:'aide',element:'action_0',destination:second.accueil}])
  assert.deepEqual(lie.pages.map(p=>p.id),['aide'])
  assert.deepEqual(lie.liens,[{source:'aide',element:'action_0',destination:'@retour'}])
})

test('Un lien enregistré dont le bouton a été retiré n’empêche plus de créer une page, et il disparaît',async t=>{
  const {appel,nouveau,page,valider}=await projetNeuf(t)
  await nouveau()
  await valider([page('liste'),page('fiche')],[{source:'liste',element:'action_0',destination:'fiche'}])
  await appel('retirer_composant',{surfaceId:'liste',id:'action_0'})
  const {liens}=await appel('lire_projet')
  await valider([page('contact')],liens)
  const apres=await appel('lire_projet')
  assert.ok(apres.pages.some(p=>p.id==='contact'))
  assert.deepEqual(apres.liens,[])
})

test('Une page créée directement par un agent avec creer_surface retire aussi la page d’accueil',async t=>{
  const {appel,nouveau}=await projetNeuf(t)
  await nouveau()
  await appel('creer_surface',{surfaceId:'home',composants:nouvellePage({nom:'Home',description:'Bonjour.'})})
  const projet=await appel('lire_projet')
  assert.deepEqual(projet.pages.map(p=>p.id),['home'])
  assert.equal(projet.active,'home')
})

test('Supprimer une page retire ses liens dans les deux sens ; l’annulation la rend ; la dernière page reste',async t=>{
  const {appel,nouveau,page,valider}=await projetNeuf(t)
  await nouveau()
  await valider([page('a'),page('b'),page('c')],[{source:'a',element:'action_0',destination:'b'},{source:'b',element:'action_0',destination:'c'}])
  const avant=await appel('lire_projet')
  const apres=await appel('supprimer_page',{revision:avant.revision,surfaceId:'b',confirmer:true})
  assert.deepEqual(apres.pages.map(p=>p.id),['a','c'])
  assert.deepEqual(apres.liens,[])
  const rendu=await appel('historique_plan',{revision:apres.revision,sens:'annuler'})
  assert.deepEqual(rendu.pages.map(p=>p.id),['a','b','c'])
  assert.equal(rendu.liens.length,2)
  let r=rendu
  for(const id of ['a','b'])r=await appel('supprimer_page',{revision:r.revision,surfaceId:id,confirmer:true})
  await assert.rejects(appel('supprimer_page',{revision:r.revision,surfaceId:'c',confirmer:true}),/au moins une page/)
})

test('Le nom du projet et le nombre d’esquisses suivent les archives indépendamment du nom des pages',async t=>{
  const {appel,nouveau,page}=await projetNeuf(t)
  const vide=await nouveau()
  const actif=await appel('valider_plan',{nomProjet:'Atelier du port',revision:vide.revision,pages:[page('esquisse_1'),page('esquisse_2'),page('contact')],liens:[]})
  assert.equal(actif.nomProjet,'Atelier du port')
  const modifie=await appel('valider_plan',{revision:actif.revision,pages:[{id:'esquisse_1',nom:'Panier'},{id:'contact',nom:'Esquisse 8'}],liens:[]})
  assert.equal(modifie.nomProjet,actif.nomProjet)
  const neuf=await appel('reinitialiser_projet',{revision:modifie.revision,action:'nouveau',nomProjet:'Studio',confirmer:true})
  const [ancien]=neuf.archives
  assert.equal(neuf.nomProjet,'Studio')
  assert.equal(ancien.nomProjet,'Atelier du port')
  assert.equal(ancien.total,3)
  assert.equal(ancien.esquisses,2)
  const retour=await appel('reinitialiser_projet',{revision:neuf.revision,action:'archive',archive:ancien.id,confirmer:true})
  assert.equal(retour.nomProjet,'Atelier du port')
  assert.equal(retour.archives[0].nomProjet,'Studio')
  assert.equal(retour.archives[0].pages,0)
  assert.deepEqual(retour.pages,modifie.pages)
})
