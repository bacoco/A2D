import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {persister} from '../../packages/mcp/persistance.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {nouvellePage,navigable,communs} from '../../catalogues/dsfr/page.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {reorganiser} from '../../catalogues/dsfr/disposition.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}

const pages=['accueil','suite','confirmation'].map(id=>({id,nom:id,description:'Une étape',boutons:['Poursuivre','Aide']}))
const liens=[{source:'accueil',element:'action_0',destination:'suite'},{source:'suite',element:'action_0',destination:'confirmation'}]
const filtre={type:'Bouton',texte:'POURsuivre'}
const modification={champ:'libelle',valeur:'Continuer'}
const exclure=[{surfaceId:'confirmation',id:'action_0'}]

async function ouvrir(t,dossier){
  const coeur=new Coeur(doc,controle,reorganiser,communs)
  const o={doc,coeur,nouvellePage,navigable,exemples:{}}
  if(dossier)persister(o,dossier)
  const client=await clientLocal(o)
  t.after(()=>client.close())
  async function appel(name,args={}){
    const r=await client.callTool({name,arguments:args})
    if(r.isError)throw Error(r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  if(!coeur.surfaces().length)await appel('valider_plan',{pages,liens,revision:0})
  const proposer=async()=>{
    const {recherche}=await appel('rechercher_elements',{filtre})
    const {proposition}=await appel('proposer_lot',{recherche,modification,exclure})
    return {proposition}
  }
  return {o,coeur,appel,proposer}
}

test('Recherche par page, sous-arbre, propriété et variable héritée, indépendamment du rendu',async t=>{
  const {appel}=await ouvrir(t)
  const cible={surfaceId:'suite',id:'action_0'}
  await appel('retoucher',{...cible,proprietes:{priorite:'secondaire'}})
  await appel('modifier_theme',{light:{primary:'#000091'}})
  await appel('modifier_theme',{...cible,light:{primary:'#000092'}})
  const chercher=async f=>(await appel('rechercher_elements',{filtre:f})).cibles
  assert.equal((await chercher(filtre)).length,3)
  const r=await chercher({...filtre,variable:'primary',style:{propriete:'priorite',valeur:'secondaire'}})
  assert.equal(r.length,1)
  assert.deepEqual(r[0].variable,{nom:'primary',source:'suite/action_0',valeur:'#000092'})
  assert.equal(r[0].destination,'confirmation')
  assert.equal((await chercher({...cible})).length,1)
  assert.equal((await chercher({surfaceId:'accueil',type:'bouton',variable:'primary'}))[0].variable.source,'*')
  assert.deepEqual(await chercher({variable:'radius'}),[])
  await assert.rejects(chercher({id:'action_0'}),/sous-arbre/)
  await assert.rejects(chercher({couleur:'var(--primary)'}))
})

test('Un seul accord et une seule annulation pour deux écrans, avec exclusions et liens conservés',async t=>{
  const {appel,coeur}=await ouvrir(t)
  const avant=coeur.instantane()
  const {recherche}=await appel('rechercher_elements',{filtre})
  await assert.rejects(appel('proposer_lot',{recherche,modification,exclure:[...exclure,...exclure]}),/répétée/)
  const refus=await appel('proposer_lot',{recherche,modification,exclure})
  await appel('rejeter_lot',{proposition:refus.proposition})
  await assert.rejects(appel('appliquer_lot',{proposition:refus.proposition}))
  const {proposition,ecarts,exclusions}=await appel('proposer_lot',{recherche,modification,exclure})
  assert.deepEqual(ecarts.map(c=>c.destination),['suite','confirmation'])
  assert.deepEqual(exclusions.map(c=>c.surfaceId),['confirmation'])
  assert.deepEqual(coeur.instantane(),avant)
  assert.deepEqual(await appel('appliquer_lot',{proposition}),{proposition,appliques:2})
  assert.equal(coeur.lire('suite','action_0').components[0].libelle,'Continuer')
  assert.equal(coeur.lire('confirmation','action_0').components[0].libelle,'Poursuivre')
  assert.deepEqual((await appel('lire_projet')).liens,liens)
  assert.deepEqual(coeur.surfaces().map(id=>coeur.versions(id).length),[2,2,1])
  await assert.rejects(appel('appliquer_lot',{proposition}))
  await appel('annuler_lot',{proposition})
  assert.deepEqual(coeur.instantane(),avant)
  assert.deepEqual((await appel('lire_projet')).liens,liens)
  await assert.rejects(appel('annuler_lot',{proposition}))
})

test('Les champs communs exigent toutes les copies. Le champ propre de chaque écran reste intact.',async t=>{
  const {appel,coeur}=await ouvrir(t)
  const id='marque_entete'
  await appel('retoucher',{surfaceId:'accueil',id,proprietes:{titre:'Service'}})
  await appel('retoucher',{surfaceId:'suite',id,proprietes:{rubriqueActive:'Aide'}})
  const avant=coeur.instantane()
  const {recherche,cibles}=await appel('rechercher_elements',{filtre:{type:'Entete',texte:'Service'}})
  assert.equal(cibles.length,3)
  assert.equal(cibles[0].partages.length,3)
  const args={recherche,modification:{champ:'titre',valeur:'Équipe'}}
  await assert.rejects(appel('proposer_lot',{...args,exclure:[{surfaceId:'suite',id}]}),/copies partagées/)
  const {proposition}=await appel('proposer_lot',args)
  const messages=[]
  coeur.ecouter(m=>messages.push(m))
  await appel('appliquer_lot',{proposition})
  assert.equal(messages.length,3)
  for(const s of coeur.surfaces())assert.equal(coeur.lire(s,id).components[0].titre,'Équipe')
  assert.equal(coeur.lire('suite',id).components[0].rubriqueActive,'Aide')
  await appel('annuler_lot',{proposition})
  assert.deepEqual(coeur.instantane(),avant)
})

test('Une modification concurrente empêche même la première écriture et l’annulation ne traverse pas un autre travail',async t=>{
  const {appel,coeur,proposer}=await ouvrir(t)
  const p=await proposer()
  await appel('retoucher',{surfaceId:'suite',id:'action_0',proprietes:{libelle:'Modification concurrente'}})
  const avant=structuredClone(coeur.exporter())
  await assert.rejects(appel('appliquer_lot',p),/projet a changé/)
  assert.deepEqual(coeur.exporter(),avant)
  const lot=await proposer()
  await appel('appliquer_lot',lot)
  await appel('modifier_theme',{light:{primary:'#223344'}})
  await assert.rejects(appel('annuler_lot',lot),/projet a changé/)
  assert.deepEqual(await appel('lire_lot'),{})
  assert.equal(coeur.lire('accueil','action_0').components[0].libelle,'Continuer')
})

test('Même sans persistance, une erreur au deuxième écran restaure le premier sans diffuser de mise à jour',async t=>{
  const {appel,coeur,proposer}=await ouvrir(t)
  const p=await proposer()
  const avant=structuredClone(coeur.exporter()),messages=[]
  coeur.ecouter(m=>messages.push(m))
  const appliquer=coeur.appliquer.bind(coeur)
  t.mock.method(coeur,'appliquer',(nom,args)=>{
    if(nom==='modifier_composants'&&args.surfaceId==='suite')throw Error('Échec provoqué')
    return appliquer(nom,args)
  })
  await assert.rejects(appel('appliquer_lot',p),/Échec provoqué/)
  assert.deepEqual(coeur.exporter(),avant)
  assert.deepEqual(messages,[])
  assert.deepEqual(await appel('lire_lot'),{})
})

test('Verrou de sauvegarde, nouvelle tentative, redémarrage puis annulation',async t=>{
  const dossier=mkdtempSync(join(tmpdir(),'shape-lot-'))
  t.after(()=>rmSync(dossier,{recursive:true,force:true}))
  const {appel,coeur,proposer}=await ouvrir(t,dossier)
  const avant=coeur.instantane(),messages=[]
  const p=await proposer()
  coeur.ecouter(m=>messages.push(m))
  const verrou=join(dossier,'atelier.json.verrou')
  mkdirSync(verrou)
  await assert.rejects(appel('appliquer_lot',p),/Sauvegarde impossible/)
  assert.deepEqual(coeur.instantane(),avant)
  assert.deepEqual(messages,[])
  rmdirSync(verrou)
  await appel('appliquer_lot',p)
  const reprise=await ouvrir(t,dossier)
  assert.deepEqual(await reprise.appel('lire_lot'),{...p,nombre:2})
  await reprise.appel('annuler_lot',p)
  assert.deepEqual(reprise.coeur.instantane(),avant)
})
