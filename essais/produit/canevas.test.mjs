import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,rmSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {persister} from '../../packages/mcp/persistance.mjs'
import {nouvellePage,navigable,accueil,communs} from '../../catalogues/dsfr/page.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {reorganiser} from '../../catalogues/dsfr/disposition.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import plan from '../../examples/ink-club.json' with {type:'json'}
import {verifierLiens} from '../atelier/retouche-graphe.mjs'

const bouton={surfaceId:'home',id:'action_0',champ:'libelle',auteur:'Dessin',version:1}
const titre={...bouton,id:'titre',champ:'texte'}
const serveur=()=>({doc,coeur:new Coeur(doc,controle,reorganiser,communs),nouvellePage,navigable,accueil,exemples:{}})
async function ouvrir(t,o){
  const c=await clientLocal(o)
  t.after(()=>c.close())
  return async(name,args={})=>{
    const r=await c.callTool({name,arguments:args})
    const v=JSON.parse(r.content[0].text)
    if(r.isError)throw Error(v.erreur.message)
    return v
  }
}
async function projet(t,o=serveur()){
  const appel=await ouvrir(t,o)
  await appel('valider_plan',plan)
  return appel
}
const lire=async(appel,cible=bouton)=>(await appel('lire_surface',cible)).components[0][cible.champ]

test('Deux clients homonymes, deux pages, une retouche manuelle et une reconnexion',async t=>{
  const o=serveur(),a=await projet(t,o),b=await ouvrir(t,o)
  const autre={...bouton,surfaceId:'sessions'}
  const [un,deux]=await Promise.all([a('commencer_intervention',bouton),b('commencer_intervention',autre)])
  const vue=await a('lire_canevas')
  assert.deepEqual(vue.pages.map(p=>p.enCours.length),[1,1,0,0])
  assert.notEqual(un.intervention,deux.intervention)
  assert.ok(!JSON.stringify(vue).includes(un.jeton))
  await assert.rejects(b('publier_intervention',{...un,jeton:deux.jeton,texte:'Intrus'}),/clé/)
  await assert.rejects(b('abandonner_intervention',{...un,jeton:deux.jeton}),/clé/)
  await a('publier_intervention',{...un,texte:'Choisir la séance'})
  await b('publier_intervention',{...deux,texte:'Réserver'})
  const retour=await ouvrir(t,o)
  const voisin=await b('commencer_intervention',{...titre,version:2})
  await b('publier_intervention',{...voisin,texte:'Nouveau titre'})
  await retour('retoucher',{surfaceId:'home',id:'intro',proprietes:{texte:'Retouche manuelle'}})
  await assert.rejects(b('annuler_intervention',{...un,jeton:deux.jeton}),/clé/)
  await assert.rejects(b('annuler_intervention',{...un,surfaceId:'sessions'}),/clé/)
  await retour('annuler_intervention',un)
  await assert.rejects(retour('annuler_intervention',un),/changé/)
  assert.equal(await lire(retour),un.avant)
  assert.equal(await lire(retour,autre),'Réserver')
  assert.equal(await lire(retour,titre),'Nouveau titre')
  assert.equal(await lire(retour,{...titre,id:'intro'}),'Retouche manuelle')
  assert.equal(verifierLiens(plan.pages,await retour('lire_parcours'),plan.liens),6)
  const home=(await retour('lire_canevas')).pages[0]
  assert.equal(home.activite[0].annulation,true)
  assert.equal(home.activite[0].intervention,un.intervention)
  assert.equal(home.enCours.length,0)
  assert.ok(!JSON.stringify(await a('versions',bouton)).includes(un.jeton))
})

test('Un seul gagnant sur la même cible, même après un retour au texte précédent',async t=>{
  const appel=await projet(t)
  const un=await appel('commencer_intervention',bouton)
  const deux=await appel('commencer_intervention',bouton)
  await appel('publier_intervention',{...un,texte:'Choisir'})
  await assert.rejects(appel('publier_intervention',{...un,texte:'Rejouer'}),/clé/)
  await assert.rejects(appel('publier_intervention',{...deux,texte:'Écraser'}),/changé/)
  assert.equal((await appel('lire_canevas')).pages[0].enCours[0].conflit,true)
  await appel('abandonner_intervention',deux)
  await appel('retoucher',{...bouton,proprietes:{libelle:'Humain'}})
  await assert.rejects(appel('annuler_intervention',un),/changé/)
  assert.equal(await lire(appel),'Humain')
  await appel('retoucher',{...bouton,proprietes:{libelle:'Choisir'}})
  await assert.rejects(appel('annuler_intervention',un),/changé/)
  assert.equal(await lire(appel),'Choisir')
})

test('Une réaffectation du bouton bloque la publication et son annulation, sans bloquer une autre cible',async t=>{
  const appel=await projet(t)
  const un=await appel('commencer_intervention',bouton)
  const autre=await appel('commencer_intervention',titre)
  const modifier=(revision,destination)=>appel('valider_plan',{revision,pages:[],liens:plan.liens.map(l=>
    l.source==='home'&&l.element==='action_0'?{...l,destination}:l)})
  await modifier(1,'confirmation')
  assert.equal((await appel('lire_canevas')).pages[0].enCours[0].conflit,true)
  await assert.rejects(appel('publier_intervention',{...un,texte:'Choisir'}),/changé/)
  await appel('publier_intervention',{...autre,texte:'Nouveau titre'})
  const deux=await appel('commencer_intervention',{...bouton,version:2})
  await appel('publier_intervention',{...deux,texte:'Confirmer'})
  await modifier(2,'sessions')
  await assert.rejects(appel('annuler_intervention',deux),/changé/)
  await appel('annuler_intervention',autre)
  assert.equal(await lire(appel),'Confirmer')
})

test('Un accueil retiré puis recréé au même numéro de version perd ses annonces',async t=>{
  const appel=await ouvrir(t,serveur())
  await appel('reinitialiser_projet',{revision:0,action:'nouveau',surfaceId:'home',confirmer:true})
  const ancien=await appel('commencer_intervention',titre)
  await appel('valider_plan',{revision:1,pages:[plan.pages[1]],liens:[]})
  await appel('valider_plan',{revision:2,pages:[plan.pages[0]],liens:[]})
  await assert.rejects(appel('publier_intervention',{...ancien,texte:'Accueil'}),/clé/)
  assert.equal(await lire(appel,titre),plan.pages[0].composants.find(c=>c.id==='titre').texte)
})

test('Échec disque, nouvel essai, redémarrage, clé absente du fichier et annulation persistante',async t=>{
  const dossier=mkdtempSync(join(process.cwd(),'.essai-canevas-'))
  t.after(()=>rmSync(dossier,{recursive:true,force:true}))
  const charger=()=>{const o=serveur();persister(o,dossier);return o}
  const appel=await projet(t,charger())
  const un=await appel('commencer_intervention',bouton)
  const fichier=join(dossier,'atelier.json')
  const publier=()=>appel('publier_intervention',{...un,texte:'Séances'})
  mkdirSync(fichier+'.verrou')
  await assert.rejects(publier(),/Sauvegarde/)
  assert.equal(await lire(appel),un.avant)
  rmdirSync(fichier+'.verrou')
  await publier()
  assert.ok(!readFileSync(fichier,'utf8').includes(un.jeton))
  const retour=await ouvrir(t,charger())
  assert.equal(await lire(retour),'Séances')
  assert.equal((await retour('lire_canevas')).pages[0].activite[0].auteur,bouton.auteur)
  await retour('annuler_intervention',un)
  assert.equal(await lire(await ouvrir(t,charger())),un.avant)
})

test('Expiration, cible commune, texte identique, version périmée et historique tronqué',async t=>{
  const o=serveur(),appel=await projet(t,o)
  const expiration=await appel('commencer_intervention',titre)
  o.interventions.get(expiration.intervention).expire=0
  await assert.rejects(appel('publier_intervention',{...expiration,texte:'Tard'}),/expirée/)
  await appel('valider_plan',{revision:1,pages:[{id:'commun',nom:'Autre'}],liens:plan.liens})
  await assert.rejects(appel('commencer_intervention',{...titre,surfaceId:'commun',id:'marque_entete',champ:'titre'}),/propre/)
  const un=await appel('commencer_intervention',bouton)
  await assert.rejects(appel('publier_intervention',{...un,texte:un.avant}),/un seul champ/)
  await appel('publier_intervention',{...un,texte:'Choisir'})
  await assert.rejects(appel('commencer_intervention',titre),/changé/)
  for(let i=0;i<49;i++)o.coeur.appliquer('retoucher',{...titre,proprietes:{texte:'Titre '+i}})
  await assert.rejects(appel('annuler_intervention',un),/changé/)
  assert.equal(await lire(appel),'Choisir')
})

test('Le canevas fournit les aperçus sur demande et retient les positions sans déplacer la carte',async t=>{
  const appel=await projet(t)
  const vue=await appel('lire_canevas',{apercus:true})
  const {revision}=await appel('lire_projet')
  assert.equal(vue.pages[1].surface.surfaceId,'sessions')
  assert.equal(vue.revision,revision)
  const position={surfaceId:'sessions',revision,x:-123,y:83,canevas:true}
  await appel('placer_page',position)
  const suite=await appel('lire_canevas')
  assert.deepEqual(suite.pages[1].position,{x:-123,y:83})
  assert.equal(suite.pages[1].surface,undefined)
  assert.deepEqual((await appel('lire_projet')).positions,{})
  await assert.rejects(appel('placer_page',position))
  await assert.rejects(appel('placer_page',{...position,revision:suite.revision,canevas:false}))
  assert.equal((await appel('lire_canevas')).revision,suite.revision)
})

test('Les déplacements de la carte et du canevas ne se bloquent pas entre eux',async t=>{
  const appel=await projet(t)
  const point={surfaceId:'sessions',x:10,y:15}
  const {revision}=await appel('lire_projet')
  const libre=await appel('lire_canevas')
  const modifie=await appel('placer_page',{...point,canevas:true,revision:libre.revision})
  const carte=await appel('placer_page',{...point,revision,x:70})
  assert.equal(carte.positions.sessions.x,70)
  await appel('placer_page',{...point,canevas:true,revision:modifie.revisionCanevas,x:-40})
  assert.equal((await appel('lire_canevas')).pages[1].position.x,-40)
  assert.equal((await appel('lire_projet')).revision,carte.revision)
})

test('Le canevas tient compte des liens des composants et de la priorité du plan',async t=>{
  const appel=await ouvrir(t,serveur())
  const copie=structuredClone(plan)
  const composants=copie.pages[0].composants
  composants[composants.findIndex(c=>c.id==='action_0')]={id:'action_0',component:'Lien',libelle:'Détails',lien:'https://exemple.fr/'}
  copie.liens=[]
  const vue=await appel('valider_plan',copie)
  const lire=async()=> (await appel('lire_canevas')).liens.filter(l=>l.source==='home'&&l.element==='action_0').map(l=>l.destination)
  assert.deepEqual(await lire(),['https://exemple.fr/'])
  await appel('valider_plan',{pages:[],revision:vue.revision,liens:[{source:'home',element:'action_0',destination:'sessions'}]})
  assert.deepEqual(await lire(),['sessions'])
})
