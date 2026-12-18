import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {persister} from '../../packages/mcp/persistance.mjs'

// La migration concerne un atelier ouvert, pas la consultation par l'exporteur Git.
test('Une ancienne sauvegarde conserve une identité après deux ouvertures',t=>{
  const dossier=mkdtempSync(join(tmpdir(),'shape-identite-'))
  t.after(()=>rmSync(dossier,{recursive:true,force:true}))
  const fichier=join(dossier,'atelier.json')
  const projet={revision:1,noms:[],liens:[]},archive={id:'archive-id',avant:{projet:{revision:0,noms:[],liens:[]}}}
  writeFileSync(fichier,JSON.stringify({format:1,generation:'avant',projet,archives:[archive],derniere:{avant:{projet:archive.avant.projet}},historique:{},contextes:[],propositions:[],theme:{}}))
  const ouvrir=(identifierProjet=false)=>{const o={coeur:{restaurer(){},exporter:()=>({})}};persister(o,dossier,{identifierProjet});return o}
  const avant=readFileSync(fichier,'utf8')
  assert.equal(ouvrir().projet.espace,undefined);assert.equal(readFileSync(fichier,'utf8'),avant)
  const premier=ouvrir(true)
  assert.ok(premier.projet.espace)
  assert.equal(premier.archives[0].avant.projet.espace,'archive-id')
  assert.equal(premier.derniere.avant.projet.espace,'archive-id')
  const sauvegarde=readFileSync(fichier,'utf8')
  assert.equal(ouvrir(true).projet.espace,premier.projet.espace)
  assert.equal(readFileSync(fichier,'utf8'),sauvegarde)
})
