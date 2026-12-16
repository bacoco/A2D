import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {llm} from '../../packages/llm/index.mjs'
import {combiner,verifierPlan} from '../../packages/llm/composition.mjs'
import {nouvellePage,communs} from '../../catalogues/dsfr/page.mjs'
import {preparation} from '../../catalogues/dsfr/variantes.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}

const surfaceId='vente'
const blocs=['titre','intro','action_0']
const colonne=(largeur,...blocs)=>({largeur,blocs})
const A={resume:'Lecture continue',lignes:[[colonne(12,...blocs)]]}
const B={resume:'Action à droite',lignes:[[colonne(8,'titre','intro'),colonne(4,'action_0')]]}
const C={resume:'Action au centre',lignes:[[colonne(12,'titre')],[colonne(12,'action_0','intro')]]}
function image(n){
  const png=new PNG({width:64,height:64})
  png.data.fill(n)
  return PNG.sync.write(png).toString('base64')
}
async function banc(t){
  const coeur=new Coeur(doc,controle,undefined,communs)
  for(const id of [surfaceId,'contact'])coeur.appliquer('creer_surface',{surfaceId:id,composants:nouvellePage({nom:id,description:'Introduction',boutons:['Envoyer']}),donnees:{code:12}})
  const client=await clientLocal({doc,coeur,nouvellePage,exemples:{planche:[],dossier:[]},images:async n=>image(n==='planche'?11:22)})
  t.after(()=>client.close())
  let couleur=30
  const outil=await llm(client,{modele:'simulation',vision:true,simulation:true},{preparation,capturer:async()=>({data:image(couleur+=15)})})
  const appels=[]
  t.mock.method(global,'fetch',async(_,init)=>new Promise(resolve=>{
    appels.push({messages:JSON.parse(init.body).messages,repondre:plan=>resolve(plan?Response.json({choices:[{message:{content:JSON.stringify(plan)}}]}):new Response('',{status:503}))})
  }))
  const appel=async(name,args={})=>{
    const r=await outil.appeler({name,arguments:{surfaceId,...args}})
    const data=JSON.parse(r.content[0].text)
    if(r.isError)throw Error(data.erreur.message)
    return data
  }
  async function attendre(condition){
    for(let n=0;n<200;n++){
      if(await condition())return
      await new Promise(resolve=>setTimeout(resolve,5))
    }
    assert.fail('Résultat attendu absent')
  }
  const depart=coeur.instantane()
  const {lot}=await appel('proposer_variantes',{demande:'Trois variantes',references:[{numero:1,url:'data:image/png;base64,'+image(9)}]})
  await attendre(()=>appels.length===3)
  const lire=async()=> (await appel('lire_variantes',{lot})).propositions
  const fini=()=>attendre(async()=>(await lire()).every(c=>c.id||c.erreur))
  return {coeur,appel,appels,lire,lot,depart,attendre,fini}
}

test('Trois appels parallèles avec deux références, capture et pièce. Une seule écriture après choix, puis annulation',async t=>{
  const {coeur,appel,appels,lire,lot,depart,attendre,fini}=await banc(t)
  for(const {messages} of appels){
    const images=messages[1].content.filter(p=>p.type==='image_url').map(p=>p.image_url.url.split(',')[1])
    assert.deepEqual(images,[11,22,45,9].map(image))
    assert.match(messages[1].content[0].text,/Introduction/)
  }
  assert.equal(new Set(appels.map(a=>a.messages.at(-1).content)).size,3)
  appels[1].repondre(B)
  await attendre(async()=>!!(await lire())[1].id)
  assert.equal((await lire()).filter(c=>c.id).length,1)
  appels[0].repondre(A);appels[2].repondre(C)
  await fini()
  const [,b]=await lire()
  const apercu=await appel('apercu_variante',{id:b.id})
  assert.equal(apercu.components.find(c=>c.component==='Grille').enfants.length,2)
  assert.deepEqual(coeur.instantane(),depart)
  await appel('choisir_variante',{lot,id:b.id})
  assert.deepEqual(coeur.lire(surfaceId),apercu)
  assert.equal(coeur.versions(surfaceId).length,2)
  assert.deepEqual(coeur.instantane()[1],depart[1])
  await assert.rejects(appel('choisir_variante',{lot,id:b.id}),/changé/)
  coeur.appliquer('annuler',{surfaceId})
  assert.deepEqual(coeur.instantane(),depart)
})

test('Un doublon est redemandé seul. Échec isolé, reprise, combinaison graphique et refus après édition concurrente',async t=>{
  const {appel,coeur,appels,lire,lot,depart,attendre,fini}=await banc(t)
  appels[0].repondre(A)
  await attendre(async()=>!!(await lire())[0].id)
  appels[1].repondre(A);appels[2].repondre(null)
  await attendre(()=>appels.length===4)
  assert.match(JSON.stringify(appels[3].messages.at(-1)),/Trop proche/)
  appels[3].repondre(B)
  await fini()
  const [a,b,c]=await lire()
  assert.ok(c.erreur&&a.id&&b.id)
  await appel('relancer_variante',{lot,lettre:'C'})
  await attendre(()=>appels.length===5)
  appels[4].repondre(C)
  await fini()
  assert.deepEqual((await lire()).slice(0,2),[a,b])
  await appel('combiner_variantes',{lot,base:'B',source:'C',ligne:0})
  await fini()
  const mix=(await lire())[3]
  assert.ok(mix.id)
  assert.deepEqual(coeur.instantane(),depart)
  coeur.appliquer('retoucher',{surfaceId,id:'intro',proprietes:{texte:'Révision externe'}})
  await assert.rejects(appel('choisir_variante',{lot,id:mix.id}),/changé/)
  assert.equal(coeur.lire(surfaceId,'intro').components[0].texte,'Révision externe')
})

test('Combiner conserve les identifiants, refuse doublons, oublis et grilles invalides',()=>{
  const plan=verifierPlan(combiner(B,C,0),blocs)
  assert.deepEqual(plan.lignes.flatMap(l=>l.flatMap(c=>c.blocs)).sort(),[...blocs].sort())
  for(const c of [colonne(12,'titre'),colonne(12,...blocs,'titre'),colonne(11,...blocs)])
    assert.throws(()=>verifierPlan({...A,lignes:[[c]]},blocs))
})

test('Une régénération refusée conserve la proposition et sa capture. Un choix expiré est refusé',async t=>{
  const {appel,appels,lire,lot,attendre,fini}=await banc(t)
  ;[A,B,C].forEach((plan,i)=>appels[i].repondre(plan))
  await fini()
  const [a]=await lire()
  const avant=await appel('image_variante',{id:a.id})
  await appel('relancer_variante',{lot,lettre:'A'})
  await attendre(()=>appels.length===4)
  appels[3].repondre(null)
  await fini()
  const [actuelle]=await lire()
  assert.equal(actuelle.id,a.id)
  assert.ok(actuelle.erreur)
  assert.deepEqual(await appel('image_variante',{id:a.id}),avant)
  await assert.rejects(appel('choisir_variante',{lot,id:lot}),/prête/)
})

test('Des captures identiques déclenchent un nouvel essai même pour des structures différentes',async()=>{
  const {empreinte,ressemblent}=await import('../../packages/llm/composition.mjs')
  const a={plan:A,pixels:empreinte(image(11))}
  assert.equal(ressemblent(a,{plan:B,pixels:empreinte(image(11))}),true)
  assert.equal(ressemblent(a,{plan:B,pixels:empreinte(image(220))}),false)
})
