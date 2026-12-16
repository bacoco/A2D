// Ce banc ne doit viser que le serveur temporaire créé par le test.
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {configuration} from '../../packages/llm/modele.mjs'
import {apercuBouton,natif} from '../../packages/llm/retouche.mjs'
import {paper} from './paper-adaptateur.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const modele=configuration(process.env)
if(!modele.vision||modele.simulation)throw Error('Modèle de vision réel requis.')
const png=['planche','dossier'].map(n=>readFileSync('essais/produit/'+n+'.png','base64'))
modele.charte=()=>({png,verifier(){}})
const demande='Arrondis uniquement ce bouton et affiche “Choisir un atelier”. Montre-moi le résultat avant de l’appliquer.'
const port='15341',url='http://127.0.0.1:'+port
const serveur=spawn(process.execPath,['serveur.mjs','--mcp'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port},stdio:['ignore','pipe','inherit']})
const client=new Client({name:'comparaison',version:'1'})
const surfaceId='home'
let appels=[]
async function lire(name,args={}){
  appels.push(name)
  const r=await client.callTool({name,arguments:args})
  if(r.isError)throw Error('Refus MCP '+name)
  return JSON.parse(r.content[0].text)
}
async function decider(name,args){
  const r=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})})
  if(!r.ok||(await r.json()).isError)throw Error('Décision impossible.')
}
const etat=async()=>Promise.all(plan.pages.map(p=>lire('lire_surface',{surfaceId:p.id})))
const graphe=async()=>(await lire('lire_parcours')).filter(l=>l.destination).map(({source,element,destination})=>({source,element,destination}))
try{
  const debut=await Promise.race([once(serveur.stdout,'data'),once(serveur,'exit')])
  if(String(debut[0]).trim()!==url)throw Error('Serveur temporaire absent.')
  await client.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp')))
  await lire('valider_plan',plan)
  await lire('piloter_page',{active:surfaceId,mode:'Montrer'})
  const depart=await etat(),liens=await graphe()
  for(const tour of [1,2,3])for(const voie of tour===2?['paper','shape']:['shape','paper']){
    const c=await lire('lire_contexte',{surfaceId})
    await lire('enregistrer_contexte',{surfaceId,version:c.version,revision:c.revision,selection:[{id:'action_0'}]})
    const t=Date.now(),trace=[]
    appels=[]
    const bilan={modele:modele.modele,tour,voie,appels,trace,interventions:0}
    try{
      const reponse=await apercuBouton(lire,modele,{surfaceId,demande},voie==='paper'?paper(lire,trace):natif(lire))
      bilan.ms=Date.now()-t
      bilan.tours=reponse.tours
      bilan.outilsModele=reponse.bilan.map(b=>b.name)
      appels=[]
      const proposition=reponse.proposition
      const {apres,id,page}=await lire('lire_retouche',{proposition})
      bilan.rayon=apres.rayon
      bilan.cible=page===surfaceId&&id==='action_0'
      bilan.conforme=bilan.cible&&apres.texte==='Choisir un atelier'&&parseFloat(apres.rayon)>0&&isDeepStrictEqual(depart,await etat())
      await decider('decider_retouche',{proposition,decision:bilan.conforme?'accepter':'rejeter'})
      const final=await etat()
      bilan.liensConserves=isDeepStrictEqual(liens,await graphe())&&liens.length===6
      const attendu=structuredClone(depart)
      if(bilan.conforme)attendu[0].components.find(c=>c.id==='action_0').libelle='Choisir un atelier'
      bilan.horsCible=!isDeepStrictEqual(attendu,final)
      if(bilan.conforme)await decider('annuler_retouche',{proposition})
    }catch(e){bilan.echec=['Aucun aperçu produit.','Sélection inconnue.','Modèle indisponible.'].includes(e.message)?e.message:e.name;bilan.ms??=Date.now()-t}
    console.log(JSON.stringify(bilan))
    appels=[]
    if(!isDeepStrictEqual(depart,await etat())||(await lire('lire_projet')).retouche)throw Error('Le témoin doit rester intact.')
  }
}finally{await client.close();serveur.kill()}
