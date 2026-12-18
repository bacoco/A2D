import {designGuidance} from '../../packages/mcp/design.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readdir,readFile} from 'node:fs/promises'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {llm} from '../../packages/llm/index.mjs'
import {configuration,ecoute} from '../../packages/llm/modele.mjs'
import {transcrire} from '../../packages/llm/transcrire.mjs'
import {navigable,nouvellePage} from '../../catalogues/dsfr/page.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

const surfaceId='ecran'
async function preparer(t){
  const coeur=new Coeur(doc,controle)
  coeur.appliquer('creer_surface',{surfaceId,composants:suivi})
  const client=await clientLocal({doc,coeur,exemples:{},navigable,nouvellePage})
  t.after(()=>client.close())
  const appel=async(name,args={})=>{
    const r=await client.callTool({name,arguments:{surfaceId,...args}})
    if(r.isError)throw Error(r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  return {coeur,client,appel}
}

test('Le code du MCP n’appelle aucun modèle et n’importe pas le module LLM',async()=>{
  for(const f of await readdir('packages/mcp')){
    const code=await readFile('packages/mcp/'+f,'utf8')
    assert.doesNotMatch(code,/\bfetch\(|from '\.\.\/llm\/|modele\.mjs|ALBERT_API_KEY|albert\.api/,f)
  }
})

test('Sans réseau, le MCP enregistre une dictée transcrite et interprétée par un client, puis l’applique',async t=>{
  const reseau=t.mock.method(global,'fetch',async()=>{throw Error('Aucun appel réseau attendu.')})
  const {coeur,client,appel}=await preparer(t)
  const noms=(await client.listTools()).tools.map(o=>o.name)
  for(const nom of ['preparer_plan','interpreter_prise','apercu_audio'])assert.ok(!noms.includes(nom),nom)
  for(const nom of ['terminer_prise','enregistrer_transcription','enregistrer_interpretation','appliquer_dictee'])assert.ok(noms.includes(nom),nom)
  const {prise}=await appel('demarrer_prise',{debut:1000,type:'audio/wav'})
  await appel('ajouter_gestes',{prise,evenements:[{instant:1200,type:'click',version:1,fenetre:'maquette',cible:{id:'titre'}}]})
  const son=Buffer.from('audio de la prise')
  await appel('ajouter_audio',{prise,index:0,data:son.toString('base64')})
  await assert.rejects(appel('enregistrer_transcription',{prise,texte:'Trop tôt',segments:[{texte:'Trop tôt',debut:0,fin:10}]}),/Prise non disponible/)
  const close=await appel('terminer_prise',{prise,fin:2000})
  assert.deepEqual(Buffer.from(close.audio,'base64'),son)
  assert.equal(close.type,'audio/wav')
  assert.equal((await appel('lire_prise')).active,false)
  const transcription=await appel('enregistrer_transcription',{prise,texte:'Renomme ce titre',segments:[{texte:'Renomme ce titre',debut:0,fin:900}]})
  assert.deepEqual(transcription.associations[0].candidats.map(c=>c.cible.id),['titre'])
  await assert.rejects(appel('enregistrer_interpretation',{prise,version:1,modele:'client'}),/Question ou opérations attendues/)
  const operations=[{operation:'retoucher',id:'titre',proprietes:{texte:'Mon dossier'}}]
  const interpretation=await appel('enregistrer_interpretation',{prise,version:1,modele:'client',operations})
  assert.equal(coeur.versions(surfaceId).length,1)
  await appel('appliquer_dictee',{prise,version:1,tour:interpretation.tour})
  assert.equal(coeur.lire(surfaceId).components.find(c=>c.id==='titre').texte,'Mon dossier')
  assert.equal(reseau.mock.calls.length,0)
})

test('Le module LLM transcrit, interprète et propose un plan en passant uniquement par le MCP',async t=>{
  const {coeur,client,appel}=await preparer(t)
  const transcrits=[]
  const transcrire=async(audio,type,{cle})=>{
    transcrits.push({audio:audio.toString(),type,cle})
    return {texte:'Renomme le titre Mes démarches',segments:[{texte:'Renomme le titre Mes démarches',debut:0,fin:800}]}
  }
  const requetes=[]
  const reponses=[
    {operations:[{operation:'retoucher',id:'titre',proprietes:{texte:'Mes démarches'}}]},
    {pages:[{id:'confirmation',nom:'Confirmation',description:'Votre demande est enregistrée.',boutons:['Retour']}],
      liens:[{source:'confirmation',element:'action_0',destination:surfaceId}]}]
  t.mock.method(global,'fetch',async(url,init)=>{
    requetes.push({url,corps:JSON.parse(init.body)})
    return Response.json({choices:[{message:{content:JSON.stringify(reponses.shift())}}]})
  })
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}),{ecoute:{cle:'cle-essai'},transcrire})
  const action=async(name,args)=>{
    const r=await module.appeler({name,arguments:{surfaceId,...args}})
    assert.ok(!r.isError,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  const {prise}=await appel('demarrer_prise',{debut:0,type:'audio/webm'})
  await appel('ajouter_audio',{prise,index:0,data:Buffer.from('voix').toString('base64')})
  const transcription=await action('terminer_prise',{prise,fin:900})
  assert.deepEqual(transcrits,[{audio:'voix',type:'audio/webm',cle:'cle-essai'}])
  assert.equal(transcription.texte,'Renomme le titre Mes démarches')
  assert.equal((await appel('lire_prise')).transcription.texte,'Renomme le titre Mes démarches')
  const interpretation=await action('interpreter_prise',{prise})
  assert.equal(interpretation.modele,'simulation')
  assert.equal((await appel('lire_prise')).interpretation.tour,interpretation.tour)
  assert.ok(JSON.stringify(requetes[0].corps.messages).includes(JSON.stringify(designGuidance).slice(1,-1)))
  await appel('appliquer_dictee',{prise,version:1,tour:interpretation.tour})
  assert.equal(coeur.lire(surfaceId).components.find(c=>c.id==='titre').texte,'Mes démarches')
  const plan=await action('preparer_plan',{demande:'Ajoute une page de confirmation'})
  assert.deepEqual(plan.pages.map(p=>p.id),['confirmation'])
  assert.equal(plan.revision,(await appel('lire_projet')).revision)
  assert.equal(requetes.length,2)
  const refus=await module.appeler({name:'creer_surface',arguments:{surfaceId}})
  assert.match(refus.content[0].text,/Action LLM inconnue/)
})

test('Un lot refusé par le catalogue revient une fois au modèle avec l’erreur exacte ; un lien de plan vers une page inconnue est écarté',async t=>{
  const {coeur,client,appel}=await preparer(t)
  const formulaire=champ=>({operation:'ajouter_composant',component:'Formulaire',parent:'root',proprietes:{titre:'Votre annonce',enfants:[champ]}})
  const requetes=[]
  const reponses=[
    {operations:[formulaire({component:'ChampSaisie',proprietes:{aide:'Sans intitulé'}})]},
    {operations:[formulaire({component:'ChampSaisie',proprietes:{libelle:'Titre de l’annonce'}})]},
    {pages:[{id:'deposer',nom:'Déposer',description:'Formulaire.',boutons:['Envoyer','Retour']}],
      liens:[{source:'deposer',element:'action_0',destination:'inexistante'},{source:'deposer',element:'action_1',destination:'@retour'}]}]
  t.mock.method(global,'fetch',async(url,init)=>{
    requetes.push(JSON.parse(init.body))
    return Response.json({choices:[{message:{content:JSON.stringify(reponses.shift())}}]})
  })
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}),{ecoute:{cle:'cle-essai'},transcrire:async()=>({texte:'Ajoute un formulaire',segments:[{texte:'Ajoute un formulaire',debut:0,fin:500}]})})
  const action=async(name,args)=>{
    const r=await module.appeler({name,arguments:{surfaceId,...args}})
    assert.ok(!r.isError,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  const {prise}=await appel('demarrer_prise',{debut:0,type:'audio/webm'})
  await appel('ajouter_audio',{prise,index:0,data:Buffer.from('voix').toString('base64')})
  await action('terminer_prise',{prise,fin:600})
  const interpretation=await action('interpreter_prise',{prise})
  assert.equal(requetes.length,2)
  assert.match(requetes[1].messages.at(-1).content,/Le serveur a refusé ces opérations.*libelle/)
  await appel('appliquer_dictee',{prise,version:1,tour:interpretation.tour})
  // Un champ sans valeur liée est accepté : il reste libre dans la maquette.
  assert.ok(coeur.lire(surfaceId).components.some(c=>c.component==='ChampSaisie'&&c.libelle==='Titre de l’annonce'&&c.valeur===undefined))
  const plan=await action('preparer_plan',{demande:'Ajoute une page pour déposer une annonce'})
  assert.deepEqual(plan.liens.filter(l=>l.source==='deposer'),[{source:'deposer',element:'action_1',destination:'@retour'}])
})

test('Un plan qui recopie une page existante garde ses pages nouvelles ; sans rien de nouveau, il est refusé',async t=>{
  const {client,appel}=await preparer(t)
  const existante=(await appel('lire_projet')).pages[0].id
  const page=id=>({id,nom:id,description:'Page.',boutons:['Retour']})
  const reponses=[{pages:[page(existante),page('resiliation')],liens:[{source:existante,element:'fantome',destination:'resiliation'},{source:'resiliation',element:'action_0',destination:existante}]},{pages:[page(existante)],liens:[]}]
  t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify(reponses.shift())}}]}))
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}))
  const plan=await module.appeler({name:'preparer_plan',arguments:{surfaceId,demande:'Crée la page Résiliation'}})
  assert.deepEqual(JSON.parse(plan.content[0].text).pages.map(p=>p.id),['resiliation'])
  // Un lien qui part d'un élément absent d'une page existante est écarté.
  assert.deepEqual(JSON.parse(plan.content[0].text).liens.map(l=>l.element),['action_0'])
  const refus=await module.appeler({name:'preparer_plan',arguments:{surfaceId,demande:'Crée la page Résiliation'}})
  assert.match(refus.content[0].text,/Aucune page nouvelle/)
})

test('Le rôle Dessiner prend le modèle d’images de la connexion, range l’image par ajouter_image et ne renvoie que son adresse',async t=>{
  const {mkdtemp,readdir}=await import('node:fs/promises')
  const {tmpdir}=await import('node:os')
  const dossierImages=await mkdtemp(tmpdir()+'/shape-essai-dessin-')
  const coeur=new Coeur(doc,controle)
  const client=await clientLocal({doc,coeur,exemples:{},navigable,nouvellePage,dossierImages})
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')
  const appels=[]
  t.mock.method(global,'fetch',async(url,init)=>{
    appels.push({url:String(url),corps:init?.body&&JSON.parse(init.body)})
    if(String(url).endsWith('/models'))return Response.json({data:[{id:'texte'},{id:'images'},{id:'vecteurs'}]})
    if(String(url).endsWith('/model_group/info'))return Response.json({data:[{model_group:'texte',mode:'chat'},{model_group:'images',mode:'image_generation'},{model_group:'vecteurs',mode:'embedding'}]})
    return Response.json({data:[{b64_json:png.toString('base64')}]})
  })
  const relais='https://relais.invalid/v1'
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}),{image:{adresse:relais,cle:'cle-essai'}})
  const r=JSON.parse((await module.appeler({name:'generer_image',arguments:{description:'Un bureau partagé'}})).content[0].text)
  assert.match(r.source,/^\/images\/[0-9a-f]{16}\.png$/)
  assert.equal(r.modele,'images')
  const generation=appels.find(a=>a.url===relais+'/images/generations')
  assert.deepEqual(generation.corps,{model:'images',prompt:'Un bureau partagé',n:1,size:'512x512'}) // format par défaut
  assert.equal((await readdir(dossierImages)).length,1)
  const modeles=JSON.parse((await module.appeler({name:'lire_modeles',arguments:{}})).content[0].text)
  assert.deepEqual(modeles.image.modeles,['images'])
})

test('Un modèle de voix annoncé doit accepter le contrat réel et peut être proposé de nouveau après une panne',async t=>{
  const {client}=await preparer(t)
  const ids=['voix','format-refuse','sans-segments','cle-refusee']
  let disponible=true
  let maintenant=Date.now()
  t.mock.method(Date,'now',()=>maintenant)
  const appels=[]
  t.mock.method(global,'fetch',async(url,init)=>{
    if(String(url).endsWith('/models'))return Response.json({data:ids.map(id=>({id}))})
    if(String(url).endsWith('/model_group/info'))return Response.json({data:ids.map(model_group=>({model_group,mode:'audio_transcription'}))})
    const corps=init.body,id=corps.get('model')
    appels.push([id,corps.get('language'),corps.get('response_format')])
    if(id==='format-refuse'&&corps.get('response_format')==='diarized_json')return new Response(null,{status:400})
    if(id==='cle-refusee')return new Response(null,{status:401})
    if(id==='voix'&&!disponible)throw Error('Connexion interrompue')
    return Response.json(id==='sans-segments'?{text:''}:{text:'',segments:[]})
  })
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}),{ecoute:{adresse:'https://relais-voix.invalid/v1',modele:'voix',cle:'cle-essai'}})
  const liste=async()=>JSON.parse((await module.appeler({name:'lire_modeles',arguments:{}})).content[0].text).transcription.modeles
  assert.deepEqual(await liste(),['voix'])
  assert.deepEqual(appels.map(a=>a.slice(1)),ids.map(()=>['fr','diarized_json']))
  const refuse=await module.appeler({name:'choisir_modele',arguments:{role:'transcription',modele:'format-refuse'}})
  assert.equal(refuse.isError,true)
  disponible=false
  maintenant+=10001
  assert.match((await liste()).erreur,/Aucun modèle de transcription/)
  disponible=true
  assert.deepEqual(await liste(),['voix'])
})

test('Un serveur audio compatible sans clé accepte le format horodaté choisi dans la configuration',async t=>{
  const {client}=await preparer(t)
  const connexion=ecoute({A2UI_TRANSCRIPTION_BASE_URL:'http://127.0.0.1:8000/v1',A2UI_TRANSCRIPTION_MODEL:'voix-locale',A2UI_TRANSCRIPTION_FORMAT:'verbose_json'})
  const formats=[]
  t.mock.method(global,'fetch',async(url,init)=>{
    if(String(url).endsWith('/models'))return Response.json({data:[{id:'voix-locale',type:'automatic-speech-recognition'}]})
    if(String(url).endsWith('/model_group/info'))return new Response(null,{status:404})
    assert.equal(init.headers.Authorization,undefined)
    formats.push(init.body.get('response_format'))
    assert.equal(init.body.get('language'),'fr')
    return Response.json({text:'Envoyer',segments:[{text:'Envoyer',start:0.25,end:0.9}]})
  })
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}),{ecoute:connexion})
  const modeles=await module.appeler({name:'lire_modeles',arguments:{}})
  assert.deepEqual(JSON.parse(modeles.content[0].text).transcription.modeles,['voix-locale'])
  assert.deepEqual(await transcrire(Buffer.from('prise'),'audio/wav',connexion),{texte:'Envoyer',segments:[{texte:'Envoyer',debut:250,fin:900}]})
  assert.deepEqual(formats,['verbose_json','verbose_json'])
  await assert.rejects(transcrire(Buffer.from('prise'),'audio/wav',ecoute({})),/Aucune clé/)
})
