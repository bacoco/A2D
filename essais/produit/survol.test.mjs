import test from 'node:test'
import assert from 'node:assert/strict'
import {associer} from '../../packages/mcp/interpreter.mjs'
test('Un pointeur posé reste une indication, un clic prime et une sortie invalide le survol',()=>{
  const survol={type:'pointermove',ms:3419,instant:3419,cible:{id:'valider'}}
  const cibles=(suite=[],pauses=[])=>associer({transcription:{segments:[{debut:3467,fin:5678}]},
    evenements:[survol,...suite],pauses})[0].candidats.map(c=>c.cible.id)
  assert.deepEqual(cibles(),['valider'])
  assert.deepEqual(cibles([{type:'sortie',ms:3450}]),[])
  assert.deepEqual(cibles([],[[3420,4700]]),[])
  assert.deepEqual(cibles([{...survol,ms:3500},{type:'click',ms:3600,cible:{id:'titre'}}]),['titre'])
})
