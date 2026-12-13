import test from 'node:test'
import assert from 'node:assert/strict'
import {niveauSonore,graduation} from '../../packages/editeur/niveaux.mjs'

test('Le niveau réagit immédiatement, décroît puis revient au silence',()=>{
  const silence=new Float32Array(4096)
  assert.equal(niveauSonore(silence,0),0)
  assert.equal(niveauSonore(silence.fill(.5),0),1)
  assert.equal(niveauSonore(silence.fill(0),1),.85)
  assert.equal(niveauSonore(silence,.005),0)
  assert.ok(Math.abs(niveauSonore(silence.fill(10**(-31/20)),0)-.5**.6)<.001)
})
test('La crête se déplace dans le sens horaire et s’atténue en fin de tour',()=>{
  assert.equal(graduation(0,1,true).hauteur,81)
  assert.equal(graduation(0,0,false).hauteur,27)
  assert.ok(graduation(8,1,true).hauteur>graduation(104,1,true).hauteur)
  assert.ok(graduation(1,1,true).hauteur>graduation(0,0,true).hauteur)
})
