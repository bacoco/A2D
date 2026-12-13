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
  assert.equal(exemple?.[1],'Use A2D MCP to build Ink Club, a printmaking app. Link four screens: workshops, date picker, sign-up form and confirmation. Show /assets/wave.jpg and /assets/wheat.jpg side by side on the first screen. Open in Run mode.')
  assert.doesNotMatch(intro,/npm run -s (claude|codex)|```sh/)
  assert.ok(intro.includes('(examples/ink-club.json)'))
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
  assert.deepEqual(pages.map(p=>p.id),['ateliers','dates','inscription','confirmation'])
  assert.equal(liens.length,6)
  assert.deepEqual(liens,plan.liens)
  for(const p of plan.pages){
    const surface=await appel('lire_surface',{surfaceId:p.id})
    assert.deepEqual(surface.components,p.composants)
    assert.deepEqual(surface.dataModel,p.donnees)
  }
  const parcours=await appel('lire_parcours')
  assert.deepEqual(parcours.map(l=>[l.source,l.nom,l.destination]),[
    ['ateliers','Choose a date','dates'],['dates','Back','ateliers'],['dates','Continue','inscription'],
    ['inscription','Back','dates'],['inscription','Confirm sign-up','confirmation'],['confirmation','Back to workshops','ateliers']
  ])
})
