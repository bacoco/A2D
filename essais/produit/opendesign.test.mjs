import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wcagContrast} from 'culori'
import {lireOpenDesign,composerOpenDesign} from '../../packages/charte/opendesign.mjs'

const fichiers={manifest:readFileSync('essais/opendesign/paper/manifest.json','utf8'),css:readFileSync('essais/opendesign/paper/tokens.css','utf8'),design:readFileSync('essais/opendesign/paper/DESIGN.md','utf8')}
const theme={mode:'libre',styles:{'*':{light:{'font-sans':'Geist, sans-serif',background:'#ffffff',primary:'#000091'},dark:{primary:'#aaaaee',background:'#161616'}}}}
test('Paper : les rôles sont rapprochés, divergences explicites et choix de police préservé',()=>{
  const a=lireOpenDesign(fichiers)
  const action=a.lignes.find(l=>l.id==='light/primary')
  assert.equal(action.valeur,'#8f5d24');assert.equal(action.guide,'#111111')
  assert.equal(a.lignes.find(l=>l.id==='light/font-sans').guide,'Roboto')
  const r=composerOpenDesign(a,a.lignes.filter(l=>!l.typographie).map(l=>l.id),theme)
  assert.equal(r.global.light.primary,'#8f5d24')
  assert.equal(r.global.light['primary-foreground'],'#ffffff')
  assert.ok(wcagContrast(r.global.light['muted-foreground'],r.global.light.background)>=4.5)
  assert.equal(r.global.light['font-sans'],theme.styles['*'].light['font-sans'])
  assert.equal(r.global.darkIndependant,true)
  assert.deepEqual(r.global.dark,{...theme.styles['*'].light,...theme.styles['*'].dark})
  assert.ok(r.corrections.some(c=>c.role==='muted-foreground'))
  assert.equal(theme.styles['*'].light.primary,'#000091')
})
test('Valeurs sombres, ressources distantes et CSS inconnue : lecture documentaire',()=>{
  const a=lireOpenDesign({design:'# Test',css:':root {--bg:#fff; --fg:#111; --danger:url(https://example.org/a); --inconnu:#fff;} [data-theme="dark"] {--bg:#222; --fg:#eee;} @media (max-width:400px) {:root{--bg:red}}'})
  assert.ok(a.sombre);assert.equal(a.lignes.find(l=>l.id==='dark/background').valeur,'#222222');assert.ok(a.ignores.some(v=>v.nom==='danger'));assert.ok(a.ignores.some(v=>v.nom==='inconnu'));assert.ok(a.ignores.some(v=>v.aspect==='hors périmètre'))
  assert.ok(a.lignes.every(l=>!l.valeur.includes('http')))
  const b=lireOpenDesign({design:'# Guide seul'});assert.equal(b.lignes.length,0);assert.throws(()=>composerOpenDesign(b,[],theme))
  assert.throws(()=>lireOpenDesign({...fichiers,manifest:'{"schemaVersion":"inconnue"}'}))
})
