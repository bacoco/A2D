import {test} from 'node:test'
import assert from 'node:assert/strict'
import {agent} from '../../packages/llm/agent.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {COMPOSANTS} from '../../catalogues/dsfr/exemples.mjs'
test('Sans accès, aucun appel. Simulation de neuf appels, aucune mutation partielle.',async t=>{
  const coeur=new Coeur(doc)
  const options={coeur,doc,exemples:{}}
  const client=await clientLocal(options)
  const appel={id:'a',function:{name:'creer_surface',arguments:JSON.stringify({composants:COMPOSANTS})}}
  const requete=t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:{tool_calls:Array(9).fill(appel)}}]}))
  const sans=await agent(client)
  assert.equal((await sans({demande:'Créer'})).modifie,false)
  assert.equal(requete.mock.calls.length,0)
  const simule=await agent(client,{simulation:true,adresse:'http://127.0.0.1:5188/v1'})
  assert.match((await simule({demande:'Créer'})).texte,/huit appels/)
  assert.equal(coeur.instantane().length,0)
  // Neuf lectures de fiches passent : elles ne modifient rien.
  const lecture={id:'b',function:{name:'decrire_composant',arguments:JSON.stringify({nom:'Titre'})}}
  let tour=0
  requete.mock.mockImplementation(async()=>Response.json({choices:[{message:tour++?{content:'Lu.'}:{tool_calls:Array(9).fill(lecture)}}]}))
  assert.doesNotMatch((await simule({demande:'Lire'})).texte,/huit appels/)
  await client.close()
})

test('Pour créer une page, le modèle reçoit la planche des composants puis chaque page d’exemple ; sur une page existante, aucune sans demande',async t=>{
  const coeur=new Coeur(doc)
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')
  // « suivi » n'a pas d'image rendue, comme sur le vrai serveur : la demande doit passer quand même.
  const client=await clientLocal({coeur,doc,exemples:{planche:[],dossier:[],suivi:[]},images:async nom=>{if(nom==='suivi')throw Error('ENOENT');return png.toString('base64')}})
  const corps=[]
  t.mock.method(global,'fetch',async(_,init)=>{corps.push(JSON.parse(init.body));return Response.json({choices:[{message:{content:'Vu.'}}]})})
  const chat=await agent(client,{simulation:true,adresse:'http://127.0.0.1:5188/v1',vision:true})
  const legendes=()=>corps.at(-1).messages.at(-1).content.filter(c=>c.type==='text').map(c=>c.text).join(' | ')
  await chat({demande:'Crée la page',surfaceId:'neuve'})
  assert.match(legendes(),/Catalogue de composants.*\| .*Exemple de page.*dossier/)
  coeur.appliquer('creer_surface',{surfaceId:'existante',composants:COMPOSANTS})
  await chat({demande:'Retouche',surfaceId:'existante'})
  const dernier=corps.at(-1).messages.at(-1).content
  assert.ok(typeof dernier==='string'||!dernier.some(c=>c.type==='text'&&/Catalogue de composants|Exemple de page/.test(c.text)))
  await client.close()
})

test('Le chat insère les photos générées dans une composition imbriquée, avec ou sans légende',async t=>{
  const coeur=new Coeur(doc)
  const client=await clientLocal({coeur,doc,exemples:{}})
  t.after(()=>client.close())
  const surfaceId='vente',source='/images/1234567890abcdef.png'
  coeur.appliquer('creer_surface',{surfaceId,composants:[{id:'root',component:'Page',enfants:[]}]})
  const appel=(name,args)=>({id:name,function:{name,arguments:JSON.stringify(args)}})
  const reponses=[
    {tool_calls:[appel('generer_image',{description:'Un vase'})]},
    {tool_calls:[appel('composer',{operations:[{operation:'ajouter_composant',component:'Grille',parent:'root',proprietes:{enfants:[
      {component:'Colonne',largeur:6,enfants:[{component:'ContenuMedias',source,alternative:'Vase'}]},
      {component:'Colonne',proprietes:{largeur:6,enfants:[{component:'ContenuMedias',source,proprietes:{alternative:'Vue de côté',legende:'Collection'}}]}}
    ]}}]})]},
    {content:'Page illustrée.'}
  ]
  t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:reponses.shift()}]}))
  const chat=await agent(client,{simulation:true},undefined,async()=>({source}))
  const r=await chat({surfaceId,demande:'Améliore le design et ajoute des photos.'})
  assert.equal(r.modifie,true)
  assert.equal(r.version,2)
  const photos=coeur.lire(surfaceId).components.filter(c=>c.component==='ContenuMedias')
  assert.deepEqual(photos.map(c=>[c.source,c.alternative,c.legende]),[[source,'Vase',undefined],[source,'Vue de côté','Collection']])
})

test('Deux ajouts invalides du même lot laissent un tour de correction et les erreurs persistantes sont expliquées',async t=>{
  const coeur=new Coeur(doc)
  const client=await clientLocal({coeur,doc,exemples:{}})
  t.after(()=>client.close())
  const surfaceId='vente'
  coeur.appliquer('creer_surface',{surfaceId,composants:[{id:'root',component:'Page',enfants:[]}]})
  const ajout=(id,proprietes={})=>({id,function:{name:'composer',arguments:JSON.stringify({operations:[{operation:'ajouter_composant',component:'ContenuMedias',parent:'root',proprietes}]})}})
  let tours=0,refuser=false
  t.mock.method(global,'fetch',async()=>{
    tours++
    const message=tours===1||refuser?{tool_calls:[ajout('a'),ajout('b')]}:tours===2?{tool_calls:[ajout('c',{source:'/illustration.svg',alternative:'Illustration'})]}:{content:'Ajout effectué.'}
    return Response.json({choices:[{message}]})
  })
  const chat=await agent(client,{simulation:true})
  const r=await chat({surfaceId,demande:'Illustre cette page.'})
  assert.equal(r.modifie,true)
  assert.equal(tours,3)
  refuser=true
  const refus=await chat({surfaceId,demande:'Ajoute une autre illustration.'})
  assert.equal(refus.modifie,false)
  assert.match(refus.texte,/source/)
  assert.equal(coeur.versions(surfaceId).length,2)
  assert.equal(tours,5)
})

test('Une photo reçue indique son composant et reste utilisable quand le modèle imbrique un objet image',async t=>{
  const coeur=new Coeur(doc)
  const client=await clientLocal({coeur,doc,exemples:{}})
  t.after(()=>client.close())
  const surfaceId='vente',source='/images/1234567890abcdef.png'
  coeur.appliquer('creer_surface',{surfaceId,composants:[{id:'root',component:'Page',enfants:[]}]})
  const appel=(name,args)=>({id:name,function:{name,arguments:JSON.stringify(args)}})
  const reponses=[
    {tool_calls:[appel('generer_image',{description:'Atelier de restauration'})]},
    {tool_calls:[appel('composer',{operations:[{operation:'ajouter_composant',proprietes:{component:'ContenuMedias',image:{src:source,alt:'Atelier'}}}]})]},
    {content:'Ajout effectué.'}
  ]
  const requetes=[]
  t.mock.method(global,'fetch',async(_,init)=>{
    requetes.push(JSON.parse(init.body))
    return Response.json({choices:[{message:reponses.shift()}]})
  })
  const chat=await agent(client,{simulation:true},undefined,async()=>({source}))
  const r=await chat({surfaceId,demande:'Ajoute une photo.'})
  assert.equal(r.modifie,true)
  const exemple=JSON.parse(requetes[1].messages.at(-1).content).composant
  assert.equal(exemple.component,'ContenuMedias')
  assert.equal(exemple.proprietes.source,source)
  assert.equal(coeur.lire(surfaceId).components.find(c=>c.component==='ContenuMedias').alternative,'Atelier')
})

test('Une retouche photo ne vide pas la page si la composition échoue, même après « recommence »',async t=>{
  const coeur=new Coeur(doc)
  const client=await clientLocal({coeur,doc,exemples:{}})
  t.after(()=>client.close())
  const surfaceId='vente',source='/images/1234567890abcdef.png'
  const original={id:'bloc',component:'ContenuMedias',source:'/illustration.svg',alternative:'Enchères'}
  coeur.appliquer('creer_surface',{surfaceId,composants:[{id:'root',component:'Page',enfants:['bloc']},original]})
  const appel=(name,args)=>({id:name,function:{name,arguments:JSON.stringify(args)}})
  const retirer={operation:'retirer_composant',id:'bloc'}
  const reponses=[
    {tool_calls:[appel('generer_image',{description:'Un tableau'})]},
    {tool_calls:[appel('composer',{operations:[{operation:'ajouter_composant',component:'Inconnu',proprietes:{source}}]})]},
    {tool_calls:[appel('composer',{operations:[retirer]})]},
    {content:'Terminé.'}
  ]
  t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:reponses.shift()}]}))
  const chat=await agent(client,{simulation:true},undefined,async()=>({source}))
  const r=await chat({surfaceId,demande:'recommence',historique:[{role:'user',content:'ameliore le design photo a mettre aussi'},{role:'assistant',content:'Correction non aboutie.'},{role:'user',content:'recommence'}]})
  assert.equal(r.modifie,true)
  const page=coeur.lire(surfaceId).components
  assert.deepEqual(page.find(c=>c.id==='bloc'),original)
  assert.equal(page.filter(c=>c.source===source).length,1)
  assert.match(r.texte,/mise en page/)
  assert.equal(coeur.versions(surfaceId).length,2)
})

test('Le repli photo respecte la sélection, la demande explicite et une modification concurrente',async t=>{
  const coeur=new Coeur(doc)
  const client=await clientLocal({coeur,doc,exemples:{}})
  t.after(()=>client.close())
  const source='/images/1234567890abcdef.png'
  let tour,surfaceId
  t.mock.method(global,'fetch',async()=>{
    tour++
    if(surfaceId==='concurrent'&&tour===3)coeur.appliquer('retoucher',{surfaceId,id:'bloc',proprietes:{alternative:'Modifié ailleurs'}})
    const name=tour===1?'generer_image':'composer'
    const args=tour===1?{description:'Un tableau'}:{operations:[{operation:'ajouter_composant',component:'Inconnu',proprietes:{source}}]}
    return Response.json({choices:[{message:{tool_calls:[{id:name,function:{name,arguments:JSON.stringify(args)}}]}}]})
  })
  const chat=await agent(client,{simulation:true},undefined,async()=>({source}))
  for(surfaceId of ['concurrent','selection','refus']){
    tour=0
    const original={id:'bloc',component:'ContenuMedias',source:'/illustration.svg',alternative:'Enchères'}
    coeur.appliquer('creer_surface',{surfaceId,composants:[{id:'root',component:'Page',enfants:['bloc']},original]})
    const r=await chat({surfaceId,cible:surfaceId==='selection'?'bloc':undefined,demande:surfaceId==='refus'?'Ne mets pas de photo.':'Ajoute une photo.'})
    assert.equal(tour,3)
    assert.equal(r.modifie,false)
    const page=coeur.lire(surfaceId).components
    assert.equal(page.length,2)
    assert.equal(page.find(c=>c.id==='bloc').alternative,surfaceId==='concurrent'?'Modifié ailleurs':'Enchères')
  }
})
