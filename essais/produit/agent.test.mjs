import test from 'node:test'
import assert from 'node:assert/strict'
import {z} from 'zod'
import {voix} from '../../packages/mcp/voix.mjs'
import {partage} from '../../packages/mcp/partage.mjs'
import {readFile} from 'node:fs/promises'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {navigable,nouvellePage} from '../../catalogues/dsfr/page.mjs'
import catalogue from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {spawnSync} from 'node:child_process'

test('Les coordonnées et pauses MCP restent des paires numériques',()=>{
  const schemas=new Map()
  for(const enregistrer of [partage,voix])enregistrer((nom,forme)=>schemas.set(nom,forme),{},z.string())
  for(const points of [schemas.get('enregistrer_contexte').dessins.unwrap().element.shape.points,schemas.get('terminer_prise').pauses.removeDefault()]){
    assert.deepEqual(points.parse([[0,15]]),[[0,15]])
    for(const invalide of [[1],[1,2,3],['1',2]])assert.equal(points.safeParse([invalide]).success,false)
  }
})

test('Sans consigne, refuser avant de lancer un agent ou un serveur',async()=>{
  for(const agent of ['claude','codex']){
    const r=spawnSync(process.execPath,['atelier.mjs',agent],{encoding:'utf8'})
    assert.notEqual(r.status,0)
    assert.match(r.stderr,/Describe the app/)
  }
})

test('Le README donne directement la consigne filmée dans Claude Code',async()=>{
  const doc=await readFile('README.md','utf8')
  const intro=doc.split('## Start a session')[0]
  const exemple=intro.match(/## Exact prompt from the video[\s\S]*?```text\n([^\n]+)\n```/)
  assert.equal(exemple?.[1],"Use Shape MCP to build Ink Club, a printmaking workshop app. Read the design guide. Give the four linked screens an editorial layout with ivory paper, forest ink and orange accents. Use the Wave and Wheat artwork. Include a session picker, sign-up form and confirmation. Open in Run mode.")
  assert.doesNotMatch(intro,/npm run -s (claude|codex)|```sh/)
  assert.ok(intro.includes('(examples/ink-club.json)'))
})

test('Le client MCP reçoit le guide de design et peut le lire',async t=>{
  const client=await clientLocal({doc:catalogue,coeur:new Coeur(catalogue),exemples:{},navigable,nouvellePage})
  t.after(()=>client.close())
  assert.match(client.getInstructions(),/lire_guide_design/)
  const response=await client.callTool({name:'lire_guide_design',arguments:{}})
  assert.equal(!!response.isError,false)
  const {guidance,sources}=JSON.parse(response.content[0].text)
  assert.match(guidance,/Une retouche préserve/)
  assert.match(guidance,/Exigences de réalisation \(Impeccable\)/);assert.match(guidance,/Règles de composition \(Taste\)/)
  assert.match(sources.Impeccable,/github\.com\/pbakaus\/impeccable/)
  assert.match(sources.Taste,/github\.com\/Leonxlnx\/taste-skill/)
})

test('Le DESIGN.md du projet se lit, se remplace et part avec chaque référence de design',async t=>{
  const client=await clientLocal({doc:catalogue,coeur:new Coeur(catalogue),exemples:{},navigable,nouvellePage})
  t.after(()=>client.close())
  const lire=async()=>JSON.parse((await client.callTool({name:'lire_design',arguments:{}})).content[0].text)
  assert.equal((await lire()).personnalise,false)
  const design='# DESIGN.md\n\n## Direction\nMusée calme, bleu de Prusse.'
  assert.ok(!(await client.callTool({name:'modifier_design',arguments:{design}})).isError)
  assert.deepEqual(await lire(),{design,personnalise:true})
  const {referenceDesign}=await import('../../packages/mcp/design.mjs')
  assert.match(referenceDesign(design,undefined,'ecran'),/Musée calme, bleu de Prusse/)
  assert.match(referenceDesign(undefined,undefined,'ecran'),/Le projet n’a pas encore de référence visuelle/)
})

test('Le plan exporté de la vidéo recrée les quatre pages et leurs six liens via MCP',async t=>{
  const plan=JSON.parse(await readFile('examples/ink-club.json','utf8'))
  const client=await clientLocal({doc:catalogue,coeur:new Coeur(catalogue),exemples:{},navigable,nouvellePage})
  t.after(()=>client.close())
  async function appel(name,args={}){
    const r=await client.callTool({name,arguments:args})
    assert.ok(!r.isError,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  await appel('valider_plan',plan)
  const {pages,liens}=await appel('lire_projet')
  assert.deepEqual(pages.map(p=>p.id),['home','sessions','signup','confirmation'])
  assert.equal(liens.length,6)
  assert.deepEqual(liens,plan.liens)
  for(const p of plan.pages){
    const surface=await appel('lire_surface',{surfaceId:p.id})
    assert.deepEqual(surface.components,p.composants)
    assert.deepEqual(surface.dataModel,p.donnees)
  }
  const theme=JSON.parse(await readFile('examples/ink-club-theme.json','utf8'))
  await appel('modifier_theme',theme)
  const {styles,mode}=await appel('lire_theme')
  assert.equal(mode,'libre')
  assert.deepEqual(styles['*'],{light:theme.light,dark:theme.dark})
  const parcours=await appel('lire_parcours')
  assert.deepEqual(parcours.map(l=>[l.source,l.nom,l.destination]),[
    ['home', 'Choose a session', 'sessions'],
    ['sessions', 'Continue to sign-up', 'signup'],
    ['sessions', 'Back', 'home'],
    ['signup', 'Confirm booking', 'confirmation'],
    ['signup', 'Change session', 'sessions'],
    ['confirmation', 'Back to Ink Club', 'home']
  ])
})

test('La mise en forme remet à plat les composants imbriqués par le modèle',async()=>{
  const {aplatir}=await import('../../packages/llm/forme.mjs')
  const r=aplatir([{id:'root',component:'Page',enfants:[{id:'a',component:'Pile',enfants:[{id:'b',component:'Texte'},'c']}]},{id:'c',component:'Texte'}])
  assert.deepEqual(r.map(c=>c.id).sort(),['a','b','c','root'])
  assert.deepEqual(r.find(c=>c.id==='root').enfants,['a'])
  assert.deepEqual(r.find(c=>c.id==='a').enfants,['b','c'])
})

test('La mise en forme retire une photo impossible, suit son état et ne remplace pas une page modifiée entre-temps',async()=>{
  const {mettreEnForme}=await import('../../packages/llm/forme.mjs')
  const brouillon=[{id:'root',component:'Page',enfants:['t']},{id:'t',component:'Titre',texte:'Maison'}]
  const reponse={composants:[{id:'root',component:'Page',enfants:['t','img']},{id:'t',component:'Titre',texte:'Maison'},
    {id:'img',component:'ContenuMedias',source:'/images/photo_1.png',alternative:'Façade'}],photos:[{cle:'/images/photo_1.png',description:'Façade'}]}
  const avant=globalThis.fetch
  globalThis.fetch=async()=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(reponse)}}]}))
  try{
    const essai=async modifiee=>{
      const appels=[];let lectures=0
      const lire=async(nom,a)=>{
        appels.push([nom,a])
        if(nom==='lire_projet')return {pages:[{id:'p',nom:'Maison'}],liens:[]}
        if(nom==='lire_surface')return {components:modifiee&&lectures++?[...brouillon,{id:'x',component:'Texte',texte:'retouche'}]:brouillon}
        if(nom==='lire_design'||nom==='lire_theme')return {}
      }
      const r=await mettreEnForme(lire,{modele:'m',adresse:'http://modele.test'},{components:{}},async()=>{throw Error('refus')},{surfaceId:'p',rang:2,total:3},{verifier:async()=>({defauts:[]})}).catch(e=>e)
      return {r,appels}
    }
    const {r,appels}=await essai(false)
    assert.deepEqual(r.photosRefusees,['/images/photo_1.png'])
    const ecrit=appels.find(([n])=>n==='remplacer_arbre')[1].composants
    assert.deepEqual(ecrit.map(c=>c.id),['root','t'])
    assert.deepEqual(ecrit[0].enfants,['t'])
    const suivi=appels.filter(([n])=>n==='piloter_page').map(([,a])=>a.miseEnForme)
    assert.equal(suivi[0].rang,2);assert.equal(suivi[0].total,3);assert.equal(suivi.at(-1),null)
    const modifiee=await essai(true)
    assert.match(modifiee.r.message,/modifiée pendant la mise en forme/)
    assert.ok(!modifiee.appels.some(([n])=>n==='remplacer_arbre'))
    assert.equal(modifiee.appels.filter(([n])=>n==='piloter_page').at(-1)[1].miseEnForme,null)
  }finally{globalThis.fetch=avant}
})

test('Une page refaite garde l’en-tête commun du projet',()=>{
  const c=new Coeur(catalogue,undefined,undefined,{types:['PiedPage'],propres:[]})
  const pied={id:'pied',component:'PiedPage',ministere:'République française'}
  c.appliquer('creer_surface',{surfaceId:'a',composants:[{id:'root',component:'Page',enfants:['pied']},pied]})
  c.appliquer('creer_surface',{surfaceId:'b',composants:[{id:'root',component:'Page',enfants:['pied']},pied]})
  c.appliquer('remplacer_arbre',{surfaceId:'b',composants:[{id:'root',component:'Page',enfants:['pied']},{...pied,ministere:'Ville de Paris'}]})
  assert.equal(c.lire('a').components.find(x=>x.id==='pied').ministere,'République française')
  assert.equal(c.lire('b').components.find(x=>x.id==='pied').ministere,'République française')
})
