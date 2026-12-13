import test from 'node:test'
import assert from 'node:assert/strict'
import {z} from 'zod'
import {voix} from '../../packages/mcp/voix.mjs'
import {partage} from '../../packages/mcp/partage.mjs'
import {readFile} from 'node:fs/promises'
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
  const doc=await readFile('README.md','utf8')
  const prompt=doc.split('## Exact prompt from the video')[1].split('\n')[3]
  assert.ok(prompt.length>0)
  for(const agent of ['claude','codex'])assert.ok(doc.includes('npm run -s '+agent+' -- "'+prompt+'"'))
})
