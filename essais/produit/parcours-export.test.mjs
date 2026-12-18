import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exporterGuide,legendeParcours} from '../../packages/editeur/parcours-export.ts'

const etape={page:'home',nomPage:'Accueil',composant:'action_0',nom:'Choose a session',revision:1,version:1,id:1,action:'navigation',destination:'sessions',nomDestination:'Sessions'}
test('la légende conserve le départ, la cible et l’arrivée constatée',()=>{
  assert.equal(legendeParcours(etape),'Accueil — Cliquer « Choose a session » → Sessions')
})
test('le guide contient les identités et échappe les textes édités',()=>{
  const html=exporterGuide({titre:'</title><script>alert(1)</script>',date:'2026-12-18',etapes:[{...etape,legende:'<img src=x onerror=alert(1)>',image:'https://example.org/capture.jpg'}]})
  assert.ok(html.includes('home/action_0 · révision 1 · version 1 · arrivée sessions'))
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
  assert.doesNotMatch(html,/<script>|<img src=x|https:\/\/example\.org/)
  assert.ok(html.includes('Capture absente.'))
})
