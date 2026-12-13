import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

const depart=structuredClone(suivi)
const bloc=id=>depart.find(c=>c.id===id)
bloc('root').enfants=['fil','titre','colonnes']
bloc('colonnes').enfants=['principal','suite','aide']
bloc('principal').largeur=4
bloc('aide').largeur=3
bloc('guide').enfants=['alerte']
bloc('intro').largeurPct=60
bloc('question').largeurPct=59
depart.push({id:'suite',component:'Colonne',largeur:5,enfants:['question','intro']})
const albert=process.argv.includes('--albert')
await essai(async({appel,ab,url})=>{
  await appel('creer_surface',{composants:depart})
  const lire=async()=>(await appel('lire_surface')).components
  const verifier=async()=>{
    const composants=await lire()
    const chercher=id=>composants.find(c=>c.id===id)
    const cases=chercher('colonnes').enfants.map(chercher)
    console.log('Parts',cases.map(c=>c.largeur),'contenu',cases.map(c=>c.enfants))
    assert.deepEqual(cases.map(c=>c.largeur),[4,4,4])
    const contient=id=>id==='alerte'||chercher(id).enfants?.some(contient)
    assert.ok(contient(cases[0].id))
    for(const id of ['question','intro'])assert.ok(!chercher(id).largeurPct||chercher(id).largeurPct===100)
    if(!albert)assert.ok(!chercher('guide')&&!chercher('aide'))
  }
  await ab('open',url+'/?editeur&duo')
  await ab('set','viewport','1040','1050')
  await ab('wait','main h1')
  await ab('wait','nav.outils span')
  await ab('wait','500')
  if(albert){
    await ab('tab','new',url+'/?chat')
    await ab('wait','.conversation textarea')
    await ab('fill','.conversation textarea','déplace Avant de continuer à gauche du contenu principal')
    await ab('click','.conversation button')
    await ab('wait','--timeout','120000','.assistant')
    console.log('Chat', (await ab('get','text','.assistant')).slice(0,120))
    await ab('tab','t1')
  }else{
    await ab('find','role','button','click','--name','Déplacer','--exact')
    await ab('wait','.dimensions')
    const point=async sel=>JSON.parse(await ab('eval','document.querySelector('+JSON.stringify(sel)+').getBoundingClientRect().toJSON()'))
    const source=await point('[data-noeud=alerte] h3')
    const cible=await point('[data-case=principal]')
    const aller=(x,y)=>ab('mouse','move',String(Math.round(x)),String(Math.round(y)))
    await aller(source.left+10,source.top+10)
    await ab('mouse','down')
    await aller(source.left-8,source.top+10)
    await aller(cible.left+4,cible.top+28)
    await aller(cible.left+5,cible.top+28)
    await ab('mouse','up')
  }
  await ab('wait','700')
  await verifier()
  const mesures=JSON.parse(await ab('eval',`Array.from(document.querySelectorAll('main [data-case]'),e=>Math.round(e.getBoundingClientRect().width))`))
  console.log('Largeurs visibles',mesures)
  assert.equal(mesures.length,3)
  assert.ok(Math.max(...mesures)-Math.min(...mesures)<=1)
  const positions=JSON.parse(await ab('eval',`['alerte','piece','intro','question'].map(id=>{
    const e=document.querySelector('[data-noeud="'+id+'"]')
    const r=(e.offsetWidth?e:e.firstElementChild).getBoundingClientRect()
    return [Math.round(r.left),Math.round(r.width)]
  })`))
  console.log('Abscisse et largeur des quatre blocs',positions)
  assert.ok(positions[0][0]<positions[1][0]&&positions[1][0]<positions[2][0])
  assert.ok(positions.every(([,largeur])=>Math.abs(largeur-mesures[0]+24)<=1))
  if(albert)return
  await appel('retoucher',{id:'alerte',cible:'fil',proprietes:{titre:'Avant de poursuivre'}})
  await ab('wait','500')
  await ab('wait','.hors-selection')
  assert.match(await ab('get','text','.hors-selection'),/Avant de poursuivre/)
  if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/essais/atelier/homogene.png')
  await ab('click','.hors-selection button:last-child')
  await ab('wait','400')
  assert.equal((await lire()).find(c=>c.id==='alerte').titre,bloc('alerte').titre)
  console.log('Avertissement explicite et annulation de la retouche vérifiés.')
  for(let i=0;i<3;i++)await appel('annuler')
  assert.deepEqual(await lire(),depart)
  await appel('deplacer_composant',{id:'alerte',parent:'principal',position:0})
  assert.deepEqual((await lire()).filter(c=>c.component==='Colonne').map(c=>c.largeur),[6,6])
  console.log('Déplacement direct MCP et suppression de la colonne vide vérifiés.')
  await appel('annuler')
  await appel('composer',{operations:[
    {operation:'placer',id:'alerte',repere:'principal',cote:'gauche'},
    {operation:'repartir',id:'principal',largeur:8}
  ]})
  assert.equal((await lire()).find(c=>c.id==='principal').largeur,8)
  await appel('annuler')
  await appel('composer',{operations:[{operation:'placer',id:'intro',repere:'titre',cote:'apres'}]})
  assert.equal((await lire()).find(c=>c.id==='intro').largeurPct,100)
  console.log('Dimension explicite après déplacement et retour à la largeur de la page vérifiés.')
},albert?{ALBERT_API_KEY:process.env.ALBERT_API_KEY}:{},albert)
