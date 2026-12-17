// Après npm run build. Le serveur Shape et le navigateur tournent localement.
// Seules les réponses du fournisseur de modèle sont simulées.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {PNG} from 'pngjs'
import plan from '../../examples/ink-club.json' with {type:'json'}
import {essai} from './local.mjs'

const surfaceId='home',id='action_0'
const pixel=PNG.sync.write({width:1,height:1,data:Buffer.from([255,255,255,255])})
const reference={numero:1,url:'data:image/png;base64,'+pixel.toString('base64')}
let pendantAvis,erreurModele
const modele=createServer(async(req,res)=>{
  try{
    assert.equal(req.url,'/v1/chat/completions')
    const corps=[]
    for await(const morceau of req)corps.push(morceau)
    const {messages,tools,response_format}=JSON.parse(Buffer.concat(corps))
    const message={role:'assistant',content:'Retouche préparée.'}
    if(response_format){
      await pendantAvis?.()
      message.content=JSON.stringify({brief:23,charte:20,composition:15,lisibilite:14,coherence:10,constat:'Simulation',correction:''})
    }else if(!messages.some(m=>m.role==='tool')){
      assert.ok(tools.some(t=>t.function.name==='modifier_theme'))
      message.tool_calls=[{id:'essai',type:'function',function:{name:'modifier_theme',
        arguments:JSON.stringify({id,light:{radius:'23px'}})}}]
    }
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({choices:[{message}]}))
  }catch(e){
    erreurModele=e
    res.writeHead(500).end()
  }
})
modele.listen(0,'127.0.0.1')
await once(modele,'listening')

try{
  await essai(async({appel,url})=>{
    await appel('valider_plan',plan)
    const theme=()=>appel('lire_theme')
    const initial=await theme()
    const discuter=async()=>{
      const r=await fetch(url+'/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        demande:'Mets un arrondi de 23 px sur ce bouton.',surfaceId,cible:id,references:[reference]
      })})
      assert.equal(r.status,200)
      const resultat=await r.json()
      if(erreurModele)throw erreurModele
      return resultat
    }
    const {recherche,cibles}=await appel('rechercher_elements',{filtre:{type:'Bouton'}})
    const exclure=cibles.filter(c=>c.id!==id||!['home','sessions'].includes(c.surfaceId)).map(({surfaceId,id})=>({surfaceId,id}))
    const {proposition,ecarts}=await appel('proposer_lot',{recherche,modification:{rayon:18},exclure})
    assert.equal(ecarts.length,2)
    let themeLot
    pendantAvis=async()=>{
      assert.deepEqual(await theme(),initial)
      assert.equal((await appel('appliquer_lot',{proposition})).appliques,2)
      themeLot=await theme()
    }
    const concurrent=await discuter()
    assert.ok(themeLot,'Le lot a été appliqué pendant l’avis qui précède la publication du chat.')
    assert.equal(concurrent.modifie,false)
    assert.deepEqual(await theme(),themeLot)
    assert.equal((await appel('lire_lot')).proposition,proposition)
    assert.deepEqual((await appel('lire_projet')).liens,plan.liens)
    await appel('annuler_lot',{proposition})
    assert.deepEqual((await theme()).styles,initial.styles)

    pendantAvis=undefined
    const ordinaire=await discuter()
    assert.equal(ordinaire.modifie,true)
    assert.equal((await theme()).styles[surfaceId+'/'+id].light.radius,'23px')
    console.log('Lot de style appliqué sur deux pages pendant l’avis du chat, retouche concurrente refusée, six liens conservés et lot annulé. Envoi ordinaire publié.')
  },{
    A2UI_BASE_URL:'http://127.0.0.1:'+modele.address().port+'/v1',A2UI_MODEL:'essai-local',A2UI_VISION:'1',
    A2UI_TRANSCRIPTION_BASE_URL:'http://127.0.0.1:'+modele.address().port+'/v1',A2UI_TRANSCRIPTION_MODEL:'essai-local',
    CHROME_PATH:process.env.CHROME_PATH,HOME:process.env.HOME
  },true)
}finally{await new Promise(ok=>modele.close(ok))}
