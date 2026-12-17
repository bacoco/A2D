import test from 'node:test'
import assert from 'node:assert/strict'
import {declarations} from '../../packages/mcp/inspection.mjs'
import {ouvrirVue} from '../../packages/rendu/vue.mjs'
import {rendusTemporaires} from '../../packages/llm/rendu.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {retouches} from '../../packages/mcp/retouche.mjs'
import {champRetouchable} from '../../catalogues/dsfr/retouche.mjs'
import {nouvellePage,navigable} from '../../catalogues/dsfr/page.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import plan from '../../examples/ink-club.json' with {type:'json'}

test('Les exceptions suivent le chemin du composant et le mode sombre hérite du clair par portée',()=>{
  const theme={styles:{
    '*':{light:{background:'#ffffff',primary:'#111111',radius:'4px'},dark:{primary:'#eeeeee',radius:'8px'}},
    home:{light:{background:'#eeeeee'}},
    'home/root':{dark:{background:'#111111'}},
    'home/action':{light:{radius:'12px'}},
    'home/voisin':{light:{primary:'#000000'}}
  }}
  assert.deepEqual(declarations(theme,'dark',['*','home','home/root','home/action']),[
    {nom:'background',portee:'home/root',origine:'dark',valeur:'#111111'},
    {nom:'primary',portee:'*',origine:'dark',valeur:'#eeeeee'},
    {nom:'radius',portee:'home/action',origine:'light',valeur:'12px'}
  ])
  assert.equal(declarations(theme,'light',['*','home','home/root'])[0].portee,'home')
})

test('La copie temporaire et son thème disparaissent aussi après erreur',async()=>{
  const vues=rendusTemporaires()
  let jeton
  await assert.rejects(vues.avecVue({surfaceId:'essai'},{aspect:'dark'},async id=>{
    jeton=id
    assert.equal(vues.lire(id).surfaceId,'essai')
    assert.equal(vues.theme(id).aspect,'dark')
    throw Error('Interruption du rendu')
  }),/Interruption/)
  assert.equal(vues.lire(jeton),undefined)
  assert.equal(vues.theme(jeton),undefined)
})

test('Une vue de capture ne peut pas appeler un outil ou charger une ressource externe',async()=>{
  const base='http://127.0.0.1:5187/forme/'
  const vue=base+'?capture=ecran&essai=id'
  let filtrer
  await ouvrirVue({route:(_,fn)=>{filtrer=fn},goto:url=>assert.equal(url,vue)},base,vue,'id')
  const passe=(url,donnees)=>filtrer({
    request:()=>({url:()=>url,method:()=>donnees?'POST':'GET',postData:()=>JSON.stringify(donnees)}),
    continue:()=>true,abort:()=>false
  })
  assert.ok(passe(vue))
  assert.ok(passe(base+'theme?essai=id'))
  assert.ok(passe(base+'llm',{name:'apercu_variante',arguments:{id:'id'}}))
  assert.ok(!passe(base+'llm',{name:'apercu_variante',arguments:{id:'autre'}}))
  assert.ok(!passe(base+'outil',{name:'annuler'}))
  assert.ok(!passe(base+'theme'))
  assert.ok(!passe('https://example.org/forme/assets/image.png'))
  assert.ok(!passe('http://127.0.0.1:5187/assets/image.png'))
})

test('La comparaison d’une retouche lit une copie du bouton et refuse la proposition expirée',async t=>{
  const cible={surfaceId:'home',id:'action_0'}
  const o={doc,coeur:new Coeur(doc),exemples:{},nouvellePage,navigable,champRetouchable,
    rendus:{async verifier(surface,theme,id){
      return {defauts:[],cible:{texte:surface.components.find(c=>c.id===id).libelle,
        rayon:theme.styles['home/action_0']?.light.radius??'0px',png:'AA=='}}
    }}}
  o.retouches=retouches(o)
  const client=await clientLocal(o)
  t.after(()=>client.close())
  async function appel(name,args={}){
    const r=await client.callTool({name,arguments:args})
    assert.ok(!r.isError,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  await appel('valider_plan',plan)
  await appel('piloter_page',{active:'home',mode:'Montrer'})
  const {revision,version}=await appel('lire_contexte',cible)
  await appel('enregistrer_contexte',{...cible,revision,version,selection:[{id:cible.id}]})
  const avant=structuredClone([o.coeur.exporter(),o.theme,o.projet])
  const {proposition}=await appel('proposer_retouche',{cible:(await appel('lire_selection')).cible,texte:'Découvrir',rayon:23})
  const lire=()=>o.retouches.apercu({...cible,proposition})
  assert.equal(lire().surface.components.find(c=>c.id===cible.id).libelle,'Découvrir')
  assert.equal(lire().theme.styles['home/action_0'].light.radius,'23px')
  assert.throws(()=>o.retouches.apercu({...cible,proposition,id:'titre'}),/cible/)
  assert.deepEqual([o.coeur.exporter(),o.theme,o.projet],avant)
  await appel('decider_retouche',{proposition,decision:'rejeter'})
  assert.throws(lire,/cible/)
})
