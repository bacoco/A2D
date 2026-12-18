import {designGuidance} from '../../packages/mcp/design.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {mkdtemp,mkdir,copyFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {configuration,ecoute} from '../../packages/llm/modele.mjs'
import {agent,sansReferences,typer} from '../../packages/llm/agent.mjs'
import {llm} from '../../packages/llm/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
import {readFile} from 'node:fs/promises'

test('Le modèle inconnu reste sans image et la clé Albert reste chez Albert',()=>{
  const env={ALBERT_API_KEY:randomUUID()}
  assert.equal(configuration(env).vision,true)
  assert.equal(configuration({...env,A2UI_VISION:'0'}).vision,false)
  assert.equal(configuration({...env,ALBERT_MODEL:'autre'}).vision,false)
  const externe={...env,A2UI_BASE_URL:'https://exemple.invalid/v1/',A2UI_MODEL:'autre'}
  assert.equal(configuration(externe).cle,undefined)
  assert.equal(configuration(externe).vision,false)
  assert.throws(()=>configuration({...externe,A2UI_BASE_URL:'http://exemple.invalid/v1'}))
  assert.throws(()=>configuration({...externe,A2UI_VISION:'oui'}))
})

test('La transcription garde Albert par défaut et chaque clé ne part que vers son adresse',()=>{
  const albert=randomUUID(),chat=randomUUID(),propre=randomUUID()
  const base={ALBERT_API_KEY:albert,A2UI_BASE_URL:'https://relais.invalid/v1',A2UI_MODEL:'m',A2UI_API_KEY:chat}
  assert.deepEqual(ecoute(base),{adresse:'https://albert.api.etalab.gouv.fr/v1',modele:'whisper-large-v3',format:'diarized_json',sansCle:false,cle:albert})
  const meme={...base,A2UI_TRANSCRIPTION_BASE_URL:'https://relais.invalid/v1/',A2UI_TRANSCRIPTION_MODEL:'audio'}
  assert.deepEqual(ecoute(meme),{adresse:'https://relais.invalid/v1',modele:'audio',format:'diarized_json',sansCle:true,cle:chat})
  assert.equal(ecoute({...meme,A2UI_TRANSCRIPTION_FORMAT:'verbose_json'}).format,'verbose_json')
  assert.equal(ecoute({...meme,A2UI_TRANSCRIPTION_FORMAT:''}).format,'diarized_json')
  assert.equal(ecoute({...meme,A2UI_TRANSCRIPTION_API_KEY:''}).cle,chat)
  assert.throws(()=>ecoute({...meme,A2UI_TRANSCRIPTION_FORMAT:'text'}),/A2UI_TRANSCRIPTION_FORMAT/)
  assert.equal(ecoute({...meme,A2UI_TRANSCRIPTION_BASE_URL:'https://autre.invalid/v1'}).cle,undefined)
  assert.equal(ecoute({...meme,A2UI_TRANSCRIPTION_API_KEY:propre}).cle,propre)
  assert.throws(()=>ecoute({...base,A2UI_TRANSCRIPTION_BASE_URL:'https://autre.invalid/v1'}),/A2UI_TRANSCRIPTION_MODEL/)
  assert.throws(()=>ecoute({...meme,A2UI_TRANSCRIPTION_BASE_URL:'http://autre.invalid/v1'}),/non sécurisée/)
})

test('Un déploiement lit les réglages de son .env et garde la priorité des variables du service',async t=>{
  const dossier=await mkdtemp(join(tmpdir(),'shape-config-'))
  t.after(()=>rm(dossier,{recursive:true,force:true}))
  await writeFile(join(dossier,'.env'),'A2UI_TRANSCRIPTION_MODEL=modele-local\nA2UI_TRANSCRIPTION_FORMAT=verbose_json\nA2UI_PORT=5310\n')
  await mkdir(join(dossier,'packages'))
  const fichier=join(dossier,'packages','env.mjs')
  await copyFile(new URL('../../packages/env.mjs',import.meta.url),fichier)
  const ailleurs=join(dossier,'ailleurs')
  await mkdir(ailleurs)
  await writeFile(join(ailleurs,'.env'),'A2UI_TRANSCRIPTION_MODEL=autre-modele\n')
  const code=`await import(${JSON.stringify(pathToFileURL(fichier).href)});console.log(JSON.stringify([process.env.A2UI_TRANSCRIPTION_MODEL,process.env.A2UI_TRANSCRIPTION_FORMAT,process.env.A2UI_PORT]))`
  const sortie=execFileSync(process.execPath,['--input-type=module','-e',code],{cwd:ailleurs,env:{A2UI_PORT:'5311',PATH:process.env.PATH}})
  assert.deepEqual(JSON.parse(sortie),['modele-local','verbose_json','5311'])
})

test('Les références internes des schémas d’outils sont recopiées, sans boucle',()=>{
  const s={type:'object',properties:{surfaceId:{type:'string',minLength:1},id:{$ref:'#/properties/surfaceId',description:'Élément'},
    boucle:{type:'object',properties:{enfant:{$ref:'#/properties/boucle'}}}}}
  const r=sansReferences(s)
  delete r.properties.surfaceId
  assert.deepEqual(r.properties.id,{type:'string',minLength:1,description:'Élément'})
  assert.equal(r.properties.boucle.properties.enfant.properties.enfant.$ref,'#/properties/boucle')
})

test('Un nombre écrit entre guillemets devient un nombre là où le schéma de l’outil en attend un',()=>{
  const schema={type:'object',properties:{operations:{type:'array',items:{anyOf:[{type:'object',properties:{position:{type:'integer'},texte:{type:'string'}}}]}},etiquette:{anyOf:[{type:'string'},{type:'number'}]}}}
  assert.deepEqual(typer(schema,{operations:[{position:'2',texte:'12'}],etiquette:'3'}),{operations:[{position:2,texte:'12'}],etiquette:'3'})
  assert.deepEqual(typer(schema,{operations:[{position:'deux'}]}),{operations:[{position:'deux'}]})
})

test('Simulation HTTP compatible OpenAI, retouche MCP sans image et repli explicite',async t=>{
  const recus=[]
  const cle=randomUUID()
  const serveur=createServer(async(req,res)=>{
    let corps=''
    for await(const b of req)corps+=b
    const {messages,model,tools}=JSON.parse(corps)
    recus.push({adresse:req.url,autorise:req.headers.authorization==='Bearer '+cle,model,messages,outils:!!tools})
    // Un $ref restant vers un champ retiré fait refuser l'outil par llama.cpp.
    assert.ok(!JSON.stringify(tools??[]).includes('$ref'),'Aucun $ref dans les outils envoyés')
    if(messages.some(m=>Array.isArray(m.content)))return res.writeHead(400).end('Image input is not supported')
    const message=!tools?{content:JSON.stringify({question:'Quelle couleur ?',operations:[]})}:
      messages.at(-1).role==='tool'?{content:'Titre changé.'}:{tool_calls:[{id:'essai',type:'function',
        function:{name:'retoucher',arguments:JSON.stringify({id:'titre',proprietes:{texte:'Mon dossier'}})}}]}
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify({choices:[{message}]}))
  })
  serveur.listen(0,'127.0.0.1')
  await once(serveur,'listening')
  t.after(()=>serveur.close())
  for(const choix of ['0','1']){
    recus.length=0
    const modele=configuration({A2UI_BASE_URL:'http://127.0.0.1:'+serveur.address().port+'/api/v1/',
      A2UI_MODEL:'local',A2UI_VISION:choix,A2UI_API_KEY:cle,ALBERT_API_KEY:randomUUID()})
    const coeur=new Coeur(doc,controle)
    const surfaceId='ecran'
    coeur.appliquer('creer_surface',{surfaceId,composants:suivi})
    let captures=0
    const capturer=async()=>{
      captures++
      return {data:await readFile('docs/captures/edition.png','base64'),correspondance:{}}
    }
    const prise=randomUUID()
    const prises=new Map([[surfaceId,{prise,version:2,evenements:[],transcription:{texte:'Quelle couleur',segments:[]}}]])
    const client=await clientLocal({doc,coeur,prises,exemples:{},capturer})
    t.after(()=>client.close())
    const note={forme:'Objet',cibles:[{id:'titre'}],points:[],version:1,fil:['Repère initial']}
    const contexte=await client.callTool({name:'enregistrer_contexte',arguments:{surfaceId,version:1,revision:0,dessins:[note]}})
    assert.ok(!contexte.isError)
    const chat=await agent(client,modele)
    const module=await llm(client,modele)
    if(choix==='0'){
      const refus=await chat({demande:'Utilise la planche',image:true})
      assert.match(refus.texte,/ne lit pas les images/)
      assert.equal(refus.modifie,false)
      assert.equal(recus.length,0)
    }
    const resultat=await chat({demande:'Renomme le titre Mon dossier'})
    assert.equal(resultat.vision,false)
    assert.equal(resultat.modifie,true)
    assert.equal(coeur.lire(surfaceId).components.find(c=>c.id==='titre').texte,'Mon dossier')
    const r=await module.appeler({name:'interpreter_prise',arguments:{surfaceId,prise,consigne:''}})
    assert.equal(JSON.parse(r.content[0].text).question,'Quelle couleur ?')
    assert.equal(captures,choix==='0'?0:2)
    assert.equal(recus.length,3+captures)
    assert.equal(recus.filter(r=>r.messages.some(m=>Array.isArray(m.content))).length,captures)
    for(const r of recus){
      assert.ok(r.autorise)
      assert.equal(r.model,'local')
      assert.equal(r.adresse,'/api/v1/chat/completions')
      assert.match(JSON.stringify(r.messages),/Mes démarches/)
      // Chat sur une page existante comme interprétation vocale : guide de design et design en place à chaque requête.
      assert.ok(JSON.stringify(r.messages).includes(JSON.stringify(designGuidance).slice(1,-1)))
      assert.match(JSON.stringify(r.messages),/Design à conserver sauf demande contraire/)
      assert.match(JSON.stringify(r.messages),/Référence DESIGN.md du projet pour chaque modification/)
      assert.equal(JSON.stringify(r.messages).includes('Repère initial'),r.outils)
    }
    if(choix==='1'){
      const urls=await Promise.all(['shape','depth'].map(async name=>
        'data:image/png;base64,'+await readFile('docs/media/'+name+'.png','base64')))
      const count=recus.length
      const result=await chat({demande:'Use both images',references:urls.map((url,i)=>({numero:i+1,url}))})
      assert.equal(recus.length,count+1)
      assert.equal(result.imageAcceptee,false)
      assert.equal(result.modifie,false)
      assert.match(result.texte,/HTTP 400/)
      const parts=recus.at(-1).messages.at(-1).content
      assert.deepEqual(parts.filter(p=>p.image_url).slice(-2).map(p=>p.image_url.url),urls)
      assert.deepEqual(parts.filter(p=>p.text?.startsWith('Image ')).map(p=>p.text.slice(0,7)),['Image 1','Image 2'])
    }
  }
})

test('Une erreur de révision ne provoque aucune seconde requête',async t=>{
  const {demander,joindre}=await import('../../packages/llm/modele.mjs')
  const demande={role:'user',content:'Déplacer'}
  joindre(demande,await readFile('docs/captures/edition.png','base64'),'Maquette')
  const appels=t.mock.method(global,'fetch',async()=>new Response('Invalid model revision',{status:400}))
  const rep=await demander(configuration({}),[demande],{})
  assert.equal(rep.status,400)
  assert.equal(appels.mock.calls.length,1)
})

test('Une opération sans question explicite reste soumise à la validation MCP',async t=>{
  const coeur=new Coeur(doc,controle)
  const surfaceId='ecran',prise=randomUUID()
  coeur.appliquer('creer_surface',{surfaceId,composants:suivi})
  const prises=new Map([[surfaceId,{prise,version:1,evenements:[],transcription:{texte:'Renomme',segments:[]}}]])
  const client=await clientLocal({doc,coeur,prises,exemples:{}})
  t.after(()=>client.close())
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}))
  const operations=[{operation:'retoucher',id:'titre',proprietes:{texte:'Mon dossier'}}]
  t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify({operations})}}]}))
  const r=await module.appeler({name:'interpreter_prise',arguments:{surfaceId,prise,consigne:''}})
  const resultat=JSON.parse(r.content[0].text)
  assert.equal(resultat.question,'')
  assert.deepEqual(resultat.operations,operations)
  assert.equal(coeur.versions(surfaceId).length,1)
  await client.callTool({name:'appliquer_dictee',arguments:{surfaceId,prise,tour:resultat.tour,version:1}})
  assert.equal(coeur.lire(surfaceId).components.find(c=>c.id==='titre').texte,'Mon dossier')
})

test('Une question seule est lisible, une réponse vide ou invalide ne modifie rien',async t=>{
  const coeur=new Coeur(doc,controle)
  const surfaceId='ecran',prise=randomUUID()
  coeur.appliquer('creer_surface',{surfaceId,composants:suivi})
  const prises=new Map([[surfaceId,{prise,version:1,evenements:[],transcription:{texte:'Change le fond',segments:[]}}]])
  const client=await clientLocal({doc,coeur,prises,exemples:{}})
  t.after(()=>client.close())
  const module=await llm(client,configuration({A2UI_SIMULATION:'1'}))
  const question='Quelle teinte voulez-vous ?'
  const contenus=[JSON.stringify({question}),'{}','invalide']
  t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:{content:contenus.shift()}}]}))
  const demander=()=>module.appeler({name:'interpreter_prise',arguments:{surfaceId,prise,consigne:''}})
  const r=JSON.parse((await demander()).content[0].text)
  assert.equal(r.question,question)
  assert.deepEqual(r.operations,[])
  for(let i=0;i<2;i++){
    const refus=await demander()
    assert.ok(refus.isError)
    assert.match(refus.content[0].text,/Réponse du modèle invalide/)
  }
  assert.equal(coeur.versions(surfaceId).length,1)
})

test('Composer valide les largeurs ensemble et ne publie jamais un lot invalide',async t=>{
  const coeur=new Coeur(doc,controle)
  const surfaceId='ecran'
  coeur.appliquer('creer_surface',{surfaceId,composants:suivi})
  const client=await clientLocal({doc,coeur,exemples:{}})
  t.after(()=>client.close())
  const composer=operations=>client.callTool({name:'composer',arguments:{surfaceId,operations}})
  const largeur=id=>({operation:'retoucher',id,proprietes:{largeur:6}})
  const retirer={operation:'retirer_composant',id:'intro'}
  assert.ok((await composer([retirer,largeur('principal')])).isError)
  assert.deepEqual(coeur.lire(surfaceId).components,suivi)
  assert.ok(!(await composer([largeur('principal'),largeur('aide'),retirer])).isError)
  const resultat=coeur.lire(surfaceId).components
  assert.deepEqual(resultat.filter(c=>c.component==='Colonne').map(c=>c.largeur),[6,6])
  assert.ok(!resultat.some(c=>c.id==='intro'))
  assert.equal(coeur.versions(surfaceId).length,2)
  coeur.appliquer('annuler',{surfaceId})
  assert.deepEqual(coeur.lire(surfaceId).components,suivi)
})
