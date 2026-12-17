import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,writeFileSync,symlinkSync,linkSync,rmSync,readFileSync,mkdirSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {applyPatch} from 'diff'
import {adresseLocale} from '../../packages/application/navigateur.mjs'
import {lireProjet,proposer,remplacer,reference,retrouver,validerReponse} from '../../packages/application/proposition.mjs'

const html=readFileSync('essais/application/index.html','utf8')
const element={repere:'choix',balise:'button',texte:'Choisir'}
const id=randomUUID()
const reponse={id,texte:'Arts & Gravure',rayon:0,fond:'#FEFFFF',couleur:'#101010'}

function dossier(t){
  const dir=mkdtempSync(join(tmpdir(),'shape-essai-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('Sélection · deux libellés identiques, modification d’une seule instance et texte échappé',()=>{
  const {copie,diff}=proposer(html,element,reponse,id)
  assert.equal(copie,html.replace('id="choix">Choisir','id="choix" style="color: #101010; background-color: #FEFFFF; border-radius: 0px;">Arts &amp; Gravure'))
  assert.equal(applyPatch(html,diff),copie)
  const lignesModifiees=diff.split('\n').filter(ligne=>/^[+-](?![+-])/.test(ligne))
  assert.equal(lignesModifiees.length,2)
  assert.ok(lignesModifiees.every(ligne=>ligne.includes('data-shape-id="choix"')&&!ligne.includes('data-shape-id="suite"')))
  const styles=html.replace('id="choix"','id="choix" style="margin: 0"')
  assert.match(proposer(styles,element,reponse,id).copie,/style="margin: 0; color:/)
})

test('Ambiguïté, repère introuvable, texte dynamique et composant partagé',()=>{
  assert.throws(()=>retrouver(html,{...element,repere:null}),/ambiguë/)
  assert.throws(()=>retrouver(html.replace('"suite"','"choix"'),element),/ambiguë/)
  assert.throws(()=>retrouver(html,{...element,repere:'absent'}),/introuvable/)
  assert.throws(()=>retrouver(html.replace('Choisir','<b>Choisir</b>'),element),/littéral/)
  assert.throws(()=>retrouver(html.replace('<main','<main data-shape-partage'),element),/partagé/)
  assert.throws(()=>retrouver(html+'<div data-component="Inscriptions"></div>',element),/partagé/)
})

test('L’agent fournit une proposition liée, bornée et dépourvue de commande, chemin ou balise',()=>{
  for(const invalide of [{id},{...reponse,id:randomUUID()},{id,texte:'<img>'},{id,texte:'\x1b[31m'},
    {id,rayon:65},{id,rayon:3.5},{id,fond:'url(non)'},{id,commande:'ls'},{...reponse,fichier:'a.html'}])
    assert.throws(()=>validerReponse(invalide,id),/invalide/)
})

test('Adresses de développement locales uniquement, sans identifiants ni paramètres',()=>{
  assert.equal(adresseLocale('http://127.0.0.1:15501').port,'15501')
  for(const u of ['http://example.test/','http://localhost.example.test/','file:///index.html',
    'http://user@localhost/','http://localhost/?a=1','http://localhost/#a'])assert.throws(()=>adresseLocale(u))
})

test('Projet · refuser traversées et liens, respecter la révision à l’aller comme au retour',t=>{
  const racine=dossier(t)
  const projet=join(racine,'projet')
  const externe=join(racine,'externe.html')
  const cible=join(projet,'index.html')
  mkdirSync(projet)
  writeFileSync(externe,html)
  for(const nom of [externe,'../externe.html','.git/index.html','index.js'])assert.throws(()=>lireProjet(projet,nom))
  symlinkSync(racine,join(projet,'lien'))
  assert.throws(()=>lireProjet(projet,'lien/externe.html'))
  for(const lien of [symlinkSync,linkSync]){
    lien(externe,cible)
    assert.throws(()=>lireProjet(projet,'index.html'))
    unlinkSync(cible)
  }
  writeFileSync(cible,html)
  const initial=lireProjet(projet,'index.html')
  const modifie=remplacer(initial,'changement')
  assert.throws(()=>remplacer(initial,'autre'),/changé/)
  writeFileSync(cible,'concurrent')
  assert.throws(()=>remplacer(modifie,html),/changé/)
  assert.equal(readFileSync(cible,'utf8'),'concurrent')
  assert.equal(readFileSync(externe,'utf8'),html)
})

test('Libellé, action et destination du plan Shape et du dernier état enregistré',t=>{
  const attendu={texte:'Choose a session',action:'action_0',destination:'sessions'}
  assert.deepEqual(reference('examples/ink-club.json','home/action_0'),attendu)
  assert.throws(()=>reference('examples/ink-club.json','home/inconnue'),/absente/)
  const path=join(dossier(t),'atelier.json')
  const plan=JSON.parse(readFileSync('examples/ink-club.json','utf8'))
  const etat={components:plan.pages[0].composants}
  writeFileSync(path,JSON.stringify({format:1,projet:{liens:plan.liens},historique:{journal:[['home',[{etat:{components:[]}},{etat}]]]}}))
  assert.deepEqual(reference(path,'home/action_0'),attendu)
})
