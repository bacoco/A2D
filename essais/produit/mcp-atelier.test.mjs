import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {avecServeur} from '../atelier/client-mcp.mjs'

const surfaceId='home'
const plan={pages:[{id:surfaceId,nom:'Accueil',boutons:['Réserver']},{id:'suite',nom:'Séances'}],
  liens:[{source:surfaceId,element:'action_0',destination:'suite'}]}
const ia=['preparer_plan','mettre_en_forme','guider_page','proposer_variantes','lire_variantes','apercu_variante',
  'image_variante','relancer_variante','combiner_variantes','choisir_variante','generer_image','proposer_image','decider_image',
  'extraire_charte_ia','conversation','apercu_audio','transcrire_prise','interpreter_prise','transcrire_guidage',
  'lire_destination_image','choisir_destination_image','lire_modeles','choisir_modele']
const communs=['lire_parcours','importer_opendesign','lire_commentaires_partages','exporter_autonome','etat_export',
  'publier_maquette','etat_enregistrement','commander_enregistrement','terminer_prise','extraire_charte']

test('Le MCP public distingue les commandes communes et celles du module IA',async()=>{
  for(const seul of [true,false])await avecServeur(async({outils,appel})=>{
    const noms=new Set(outils.map(o=>o.name))
    assert.equal(noms.size,outils.length)
    for(const nom of communs)assert(noms.has(nom),nom)
    for(const nom of ia)assert.equal(noms.has(nom),!seul,nom)
    assert(outils.every(o=>o.description && o.inputSchema.type==='object'))
    const reference=await readFile(new URL('../../docs/outils-mcp.md',import.meta.url),'utf8')
    const documentes=[...reference.matchAll(/^\| `(\w+)` \|/gm)].map(m=>m[1])
    if(!seul)assert.deepEqual(documentes.sort(),[...noms].sort())
    for(const nom of ['decider_retouche','annuler_retouche','confirmer_enregistrement'])assert(!noms.has(nom),nom)
    assert.deepEqual(await appel('lire_commentaires_partages'),[])
    await assert.rejects(appel('commander_enregistrement',{action:'commencer'}),/maquette|fenêtre/i)
    await assert.rejects(appel('publier_maquette',{revision:0,espace:''}),/confirmer/)
    if(seul)await assert.rejects(appel('preparer_plan'),/not found/)
  },{seul})
})

test('Un agent prépare et valide un plan puis guide sur la bonne page, sans navigation',async t=>{
  const demandes=[]
  const modele=createServer(async(req,res)=>{
    let corps=''
    for await(const b of req)corps+=b
    demandes.push(JSON.parse(corps))
    res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(plan)}}]}))
  }).listen(0,'127.0.0.1')
  await once(modele,'listening')
  t.after(()=>modele.close())
  await avecServeur(async({appel,url})=>{
    const avant=await appel('lire_projet')
    const p=await appel('preparer_plan',{surfaceId,demande:'Deux pages avec réservation'})
    assert.equal(demandes.length,1)
    assert.equal(p.pages.length,2)
    assert.deepEqual(await appel('lire_projet'),avant)
    await appel('valider_plan',p)
    await appel('piloter_page',{active:surfaceId,mode:'Utiliser'})
    const projet=await appel('lire_projet')
    const {version}=await appel('lire_contexte',{surfaceId})
    const a={surfaceId,version,revision:projet.revision,question:'Où réserver ?'}
    const r=await appel('guider_page',a)
    assert.equal(r.cible.id,'action_0')
    assert.deepEqual(await appel('lire_projet'),projet)
    await assert.rejects(appel('guider_page',{...a,version:version+1}),/changé/)
    await assert.rejects(appel('exporter_autonome',{espace:projet.espace,revision:0}),/changé/)
    await assert.rejects(appel('lire_variantes',{surfaceId,lot:crypto.randomUUID()}),/expirée/)
    const interne=await fetch(url+'outil',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:'guider_page',arguments:a})})
    assert.equal((await interne.json()).isError,true)
  },{env:{A2UI_SIMULATION:'0',A2UI_BASE_PATH:'/forme/',A2UI_MODEL:'simulation-locale',A2UI_VISION:'0',
    A2UI_BASE_URL:'http://127.0.0.1:'+modele.address().port+'/v1'}})
})

test('Illustrations via MCP, aperçu sans écriture puis application ou rejet',async t=>{
  const illustration=await readFile(new URL('../produit/planche.png',import.meta.url))
  const maquette=JSON.parse(await readFile(new URL('../../examples/ink-club.json',import.meta.url)))
  const requetes=[]
  const modele=createServer(async(req,res)=>{
    let corps=''
    for await(const b of req)corps+=b
    requetes.push([req.url,JSON.parse(corps).prompt])
    res.end(JSON.stringify({data:[{b64_json:illustration.toString('base64')}]}))
  }).listen(0,'127.0.0.1')
  await once(modele,'listening')
  t.after(()=>modele.close())
  const adresse='http://127.0.0.1:'+modele.address().port+'/v1'
  await avecServeur(async({appel,client,url})=>{
    await appel('valider_plan',maquette)
    const id='visuel_0',description='Une gravure',alternative='La nouvelle gravure'
    const lire=async()=>(await appel('lire_surface',{surfaceId,id})).components[0]
    const depart=await lire()
    const {source}=await appel('generer_image',{description})
    assert.deepEqual(Buffer.from(await (await fetch(new URL(source,url))).arrayBuffer()),illustration)
    const proposer=async()=>{
      const r=await client.callTool({name:'proposer_image',arguments:{surfaceId,id,description,alternative}})
      assert.equal(r.content[1]?.type,'image',r.content[0]?.text)
      assert.equal(r.content[1].mimeType,'image/png')
      assert.equal(r.content[1].data,illustration.toString('base64'))
      return JSON.parse(r.content[0].text).proposition
    }
    const proposition=await proposer()
    assert.deepEqual(await lire(),depart)
    await appel('decider_image',{proposition,decision:'rejeter'})
    await assert.rejects(appel('decider_image',{proposition,decision:'appliquer'}),/expirée/)
    assert.deepEqual(await lire(),depart)
    await appel('decider_image',{proposition:await proposer(),decision:'appliquer'})
    assert.deepEqual(await lire(),{...depart,source,alternative})
    assert.deepEqual(requetes,Array(3).fill(['/v1/images/generations',description]))
  },{env:{A2UI_SIMULATION:'0',A2UI_IMAGES_BASE_URL:adresse,A2UI_IMAGES_MODEL:'simulation-image',A2UI_BASE_URL:adresse,A2UI_MODEL:'simulation-locale'}})
})

test('Une référence PNG de plus de 256 Kio passe sur les seuls appels MCP qui acceptent des images',async()=>{
  const data=await readFile(new URL('./planche.png',import.meta.url),'base64')
  assert(data.length>262144)
  const references=[{numero:1,url:'data:image/png;base64,'+data}]
  await avecServeur(async({appel,url})=>{
    const params={surfaceId,demande:'Comparer',references}
    await assert.rejects(appel('proposer_variantes',params),/modèle avec vision/)
    const chat=await appel('conversation',params)
    assert.equal(chat.modifie,false)
    assert.match(chat.texte,/ne lit pas les images/)
    const envoyer=(name,args)=>fetch(url+'mcp',{method:'POST',
      headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})})
    assert.equal((await envoyer('lire_projet',{references})).status,400)
    assert.equal((await envoyer('proposer_variantes',{...params,references:[...references,...references]})).status,400)
    assert.equal((await envoyer('conversation',{...params,demande:'x'.repeat(262145)})).status,400)
  },{env:{A2UI_VISION:'0'}})
})
