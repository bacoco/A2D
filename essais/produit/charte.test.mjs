import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {adressePublique,fichierValide,mesurer} from '../../packages/charte/mesure.mjs'
import {gestionChartes} from '../../packages/charte/service.mjs'
import {analyser,htmlPlanches,profil} from '../../packages/charte/planches.mjs'
import {evaluer,joindreCharte} from '../../packages/llm/controle-visuel.mjs'
import {direction} from '../../packages/llm/composition.mjs'
import {essaiChat} from '../../packages/llm/essai-chat.mjs'
import {mettreEnForme} from '../../packages/llm/forme.mjs'
import {designGuidance} from '../../packages/mcp/design.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {persister} from '../../packages/mcp/persistance.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {communs,nouvellePage} from '../../catalogues/dsfr/page.mjs'
import {styleCatalogue,fontesCatalogue} from '../../catalogues/dsfr/charte.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}

const sources=[{largeur:880,hauteur:720,couleurs:['#ffffff','#333333','#2255bb'],url:'data:image/png;base64,QQ=='}]
const png=['QQ==','Qg==']
const proposition=nom=>nouvellePage({nom,description:'Introduction'})
const reference={png,revision:'avant',brief:'Garder la demande intégrale.',verifier(){}}
const modele={modele:'test',vision:true,charte:()=>reference}
const note={brief:24,charte:20,composition:15,lisibilite:14,coherence:10,constat:'Action visible',correction:'Clarifie la hiérarchie.'}
const reponse=message=>Response.json({choices:[{message}]})
const json=v=>reponse({content:JSON.stringify(v)})
const images=m=>m.flatMap(x=>Array.isArray(x.content)?x.content.filter(c=>c.type==='image_url').map(c=>c.image_url.url.split(',')[1]):[])

test('Les sources refusent réseaux privés, DNS mixte, scripts, PDF invalides et cinq images',async()=>{
  for(const url of ['file:///tmp/x','http://example.org','https://127.0.0.1/','https://[::1]/','https://example.org:8443'])
    await assert.rejects(adressePublique(url))
  const publicV4={address:'93.184.216.34'}
  for(const address of ['10.0.0.1','169.254.169.254','100.64.1.1','192.168.1.1','0.0.0.0'])
    await assert.rejects(adressePublique('https://example.org',async()=>[publicV4,{address}]))
  assert.equal(await adressePublique('https://example.org',async()=>[publicV4]),publicV4.address)
  for(const f of ['data:image/svg+xml;base64,QQ==','data:application/pdf;base64,QQ==','data:image/png;base64,QQ=='])
    assert.equal(fichierValide(f),false)
  await assert.rejects(mesurer({fichiers:Array(5).fill('x')}))
  await assert.rejects(mesurer({adresse:'https://example.org',surfaceId:'a'}))
})

test('Les mesures de la source restent distinctes des estimations et du contenu de démonstration',async()=>{
  const a=await analyser({sources,valeurs:{corps:'17px',titre:'43px',police:'Inter',fond:'rgb(255,255,255)'}})
  assert.equal(a.analyse,false)
  assert.equal(a.profil.corps,17)
  assert.equal(a.css.titre,'43px')
  assert.equal(a.profil.texte,'#333333')
  const deux=htmlPlanches({...a.profil,nom:'<script>',accroche:'<img>',bouton:'Tester ici'})
  assert.equal(deux.length,2)
  assert.ok(deux.every(s=>!s.includes('<script>')&&s.includes('&lt;script&gt;')))
  assert.ok(deux[1].includes('&lt;img&gt;')&&deux[1].includes('Tester ici'))
  assert.throws(()=>profil.parse({...a.profil,action:'url(test)'}))
})

async function projet(t,dossier=mkdtempSync(join(tmpdir(),'shape-style-'))){
  const coeur=new Coeur(doc,undefined,undefined,communs)
  const o={doc,coeur,nouvellePage,exemples:{},dossierImages:join(dossier,'images'),styleCatalogue,fontesCatalogue,referencesCatalogue:()=>png}
  persister(o,dossier)
  o.chartes=gestionChartes(o,{mesurer:async()=>({sources,originaux:sources.map(s=>s.url)}),rendre:async()=>png.map(s=>Buffer.from(s,'base64')),apercusOpenDesign:async()=>[...png,...png].map(s=>Buffer.from(s,'base64'))})
  const client=await clientLocal(o)
  const lire=async(name,args={})=>{
    const r=await client.callTool({name,arguments:args})
    if(r.isError)throw Error(r.content[0].text)
    return r.content[0].type==='image'?r.content[0].data:JSON.parse(r.content[0].text)
  }
  t.after(async()=>{await client.close();rmSync(dossier,{recursive:true,force:true})})
  return {o,lire,dossier}
}
test('Deux planches confirmées, persistées hors JSON puis modifiables et réversibles par version',async t=>{
  const {o,lire,dossier}=await projet(t)
  const a=await lire('extraire_charte',{adresse:'https://example.org'})
  const args={jeton:a.jeton,profil:a.profil,mode:'personnalise'}
  await assert.rejects(lire('appliquer_charte',{validation:a.jeton}))
  await assert.rejects(lire('previsualiser_charte',{...args,profil:{...a.profil,texte:a.profil.fond}}))
  const apercu=await lire('previsualiser_charte',args)
  assert.deepEqual(apercu.images,png)
  assert.ok(apercu.html.every(h=>h.includes('Marianne')&&h.includes('data:font/woff2')))
  assert.equal(o.theme.mode,'officiel')
  const v=await lire('appliquer_charte',{validation:apercu.validation})
  assert.equal(o.theme.mode,'personnalise')
  assert.equal(o.theme.styles['*'].light['font-sans'],undefined)
  assert.equal(o.theme.styles['*'].light.primary,a.profil.action)
  assert.ok(o.projet.design.includes(a.profil.invariants))
  assert.ok(!readFileSync(join(dossier,'atelier.json'),'utf8').includes('base64'))
  const autre=await projet(t,dossier)
  assert.equal((await autre.lire('lire_charte')).active,v.active)
  for(const numero of [1,2])assert.equal(await autre.lire('lire_planche',{numero}),png[numero-1])
  const edition=await lire('editer_charte',{version:v.active})
  const b=await lire('previsualiser_charte',{jeton:edition.jeton,profil:{...edition.profil,corps:19},mode:'libre'})
  const v2=await lire('appliquer_charte',{validation:b.validation})
  assert.equal(o.theme.styles['*'].light['taille-corps'],'19px')
  assert.equal(v2.versions.length,2)
  await assert.rejects(lire('restaurer_charte',{revision:v.revision}))
  const retour=await lire('restaurer_charte',{revision:v2.revision})
  assert.equal(retour.active,v.active)
  const initial=await lire('restaurer_charte',{revision:retour.revision})
  assert.equal(o.theme.mode,'officiel')
  assert.equal(o.projet.design,undefined)
  await lire('restaurer_charte',{revision:initial.revision,version:v2.active})
  assert.deepEqual(o.chartes.contexte('a').png,png)
  writeFileSync(join(o.dossierImages,'chartes',o.projet.chartes[0].planches[0]),'modifié')
  assert.throws(()=>o.chartes.contexte('a'))
})

test('Un changement concurrent invalide l’aperçu, le plan et le remplacement de page',async t=>{
  const {o,lire}=await projet(t)
  const a=await lire('extraire_charte',{adresse:'https://example.org'})
  const b=await lire('previsualiser_charte',{jeton:a.jeton,profil:a.profil,mode:'libre'})
  const revisionDesign=o.chartes.etat()
  await lire('modifier_theme',{mode:'libre'})
  await assert.rejects(lire('appliquer_charte',{validation:b.validation}))
  const plan={revision:0,liens:[],pages:[{id:'p',nom:'Accueil'}],brief:'Brief exact'}
  await assert.rejects(lire('valider_plan',{...plan,revisionDesign}))
  await lire('valider_plan',plan)
  assert.equal(o.chartes.contexte('p').brief,plan.brief)
  await assert.rejects(lire('remplacer_arbre',{surfaceId:'p',composants:proposition('Interdit'),revisionDesign}))
  assert.equal(o.coeur.versions('p').length,1)
})

test('Le jugement exige les deux images et la vision, ne suppose aucun brief et ne fabrique pas une note',async t=>{
  assert.throws(()=>joindreCharte({vision:false},{},reference))
  assert.throws(()=>joindreCharte({vision:true},{},{png:['une']}))
  let envoi
  t.mock.method(globalThis,'fetch',async(_,options)=>{
    envoi=JSON.parse(options.body).messages
    return json(note)
  })
  const r=await evaluer(modele,{png},'capture',{demande:'Propose trois variantes de cette page.'})
  assert.deepEqual(images(envoi),[...png,'capture'])
  assert.equal(r.maximum,70)
  assert.equal(r.total,59)
  assert.equal(r.brief,null)
  t.mock.method(globalThis,'fetch',async()=>json({...note,charte:80}))
  assert.equal((await evaluer(modele,reference,'capture')).total,undefined)
})

test('Chaque refonte reçoit le guide entier et les deux planches. Un avis indépendant moins bon ne remplace pas le meilleur essai',async t=>{
  const envois=[],publies=[]
  const lire=async(n,a)=>{
    if(n==='lire_projet')return {pages:[{id:'p',nom:'Test'}],liens:[]}
    if(n==='lire_surface')return {surfaceId:'p',components:proposition('Avant'),dataModel:{}}
    if(n==='remplacer_arbre')publies.push(a)
    return {}
  }
  t.mock.method(globalThis,'fetch',async(_,options)=>{
    const m=JSON.parse(options.body).messages
    envois.push(m)
    if(envois.length===5)throw Error('interruption')
    if(m[0].content.startsWith(designGuidance))return json({composants:proposition('Essai '+envois.length)})
    return json({...note,composition:envois.length===2?15:4})
  })
  const r=await mettreEnForme(lire,modele,doc,undefined,{surfaceId:'p'},{communs,verifier:async()=>({data:'capture',defauts:[]})})
  assert.equal(envois.length,5)
  for(const m of envois){
    assert.deepEqual(images(m).slice(0,2),png)
    assert.ok(JSON.stringify(m).includes(reference.brief))
  }
  for(const i of [0,2,4])assert.ok(envois[i][0].content.startsWith(designGuidance))
  for(const i of [1,3]){
    assert.equal(envois[i].length,2)
    assert.deepEqual(images(envois[i]),[...png,'capture'])
  }
  assert.equal(r.avis.total,83)
  assert.equal(publies.length,1)
  assert.equal(publies[0].revisionDesign,'avant')
  assert.deepEqual(publies[0].composants,proposition('Essai 1'))
})

test('Un dessin ou une grille demandée prime sur les directions de comparaison',()=>{
  const blocs=['a','b','c','d']
  assert.ok(direction('B','',[],blocs).ecart({lignes:[[{largeur:12}]]}))
  assert.equal(direction('B','',[],blocs).ecart({lignes:[[{largeur:8},{largeur:4}]]}),'')
  assert.equal(direction('B','', [{}],blocs).ecart,undefined)
  assert.equal(direction('C','Une seule colonne',[],blocs).ecart,undefined)
})

test('Une retouche du chat vérifie une copie, rejette un rendu défectueux et ne publie qu’après contrôle',async t=>{
  const {o,lire}=await projet(t)
  const surfaceId='p',demande='Renommer le titre'
  await lire('creer_surface',{surfaceId,composants:proposition('Avant')})
  const titre=s=>s.components.find(c=>c.id==='titre').texte
  let refus=true,concurrent=false
  const recus=[]
  const rendus={verifier:async s=>{
    const apres=titre(s)==='Après'
    assert.equal(titre(o.coeur.lire(surfaceId)),'Avant')
    return {correspondance:{},data:apres?'nouveau':'ancien',defauts:apres&&refus?['Débordement']:[]}
  }}
  t.mock.method(globalThis,'fetch',async(_,options)=>{
    const {messages,tools}=JSON.parse(options.body)
    recus.push(messages)
    if(!tools){
      if(concurrent)await lire('modifier_theme',{mode:'libre'})
      return json(note)
    }
    if(messages.some(m=>m.role==='tool'))return reponse({content:'Terminé'})
    return reponse({content:'',tool_calls:[{id:'a',type:'function',function:{name:'retoucher',arguments:JSON.stringify({id:'titre',proprietes:{texte:'Après'}})}}]})
  })
  const agir=()=>essaiChat(o,{...modele,charte:o.chartes.contexte},rendus,undefined,undefined,{surfaceId,demande})
  await assert.rejects(agir(),/Débordement/)
  assert.equal(titre(o.coeur.lire(surfaceId)),'Avant')
  refus=false
  concurrent=true
  await assert.rejects(agir(),/charte a changé/)
  assert.equal(titre(o.coeur.lire(surfaceId)),'Avant')
  concurrent=false
  const r=await agir()
  assert.equal(r.modifie,true)
  assert.equal(r.avis.total,83)
  assert.equal(titre(o.coeur.lire(surfaceId)),'Après')
  assert.deepEqual(images(recus[0]),['ancien',...png])
  assert.deepEqual(images(recus.at(-1)),[...png,'ancien','nouveau'])
  assert.ok(recus[0][0].content.includes(designGuidance))
  await lire('annuler',{surfaceId})
  assert.equal(titre(o.coeur.lire(surfaceId)),'Avant')
})


test('Une charte OpenDesign ne publie pas un aperçu périmé et la version classique retrouve son sombre',async t=>{
  const {o,lire}=await projet(t)
  await lire('valider_plan',{revision:0,pages:[{id:'p',nom:'Accueil'}],liens:[]})
  await lire('modifier_theme',{light:{background:'#ffffff'},dark:{background:'#161616'}})
  const a=await lire('extraire_charte',{adresse:'https://example.org'})
  const b=await lire('previsualiser_charte',{jeton:a.jeton,profil:a.profil,mode:'personnalise'})
  const v=await lire('appliquer_charte',{validation:b.validation})
  const avant=structuredClone(o.theme.styles['*'])
  const od=await lire('importer_opendesign',{design:'# Charte',css:':root {--bg:#faf3df;--fg:#211b12} [data-theme="dark"] {--bg:#222222;--fg:#eeeeee}'})
  const args={jeton:od.jeton,choix:od.selection,surfaceId:'p'}
  const apercu=await lire('previsualiser_opendesign',args)
  await lire('modifier_theme',{surfaceId:'p',light:{radius:'12px'}})
  await assert.rejects(lire('appliquer_charte',{validation:apercu.validation}))
  const actuel=await lire('rafraichir_opendesign',{jeton:od.jeton,choix:od.selection})
  const a2=await lire('previsualiser_opendesign',{...args,jeton:actuel.jeton})
  await lire('appliquer_charte',{validation:a2.validation})
  assert.equal(o.theme.styles['*'].dark.background,'#222222')
  await lire('restaurer_charte',{revision:(await lire('lire_charte')).revision,version:v.active})
  assert.deepEqual(o.theme.styles['*'],avant)
  assert.equal(o.theme.styles.p.light.radius,'12px')
})
