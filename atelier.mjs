import {cheminBase} from './packages/base.mjs'
import {commande as navigateur,environnement} from './navigateur.mjs'
import {spawn,execFileSync} from 'node:child_process'
import {profil} from './profil.mjs'
import {existsSync,mkdirSync,rmdirSync} from 'node:fs'
import {setTimeout as attendre} from 'node:timers/promises'

const port=Number(process.env.A2UI_PORT??5310)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Port incorrect.')
const base=cheminBase(process.env.A2UI_BASE_PATH)
const origine='http://127.0.0.1:'+port+base.slice(0,-1)
const agent=['claude','codex'].includes(process.argv[2])?process.argv[2]:null
const brief=process.argv.slice(3).join(' ').trim()
if(agent&&!brief)throw Error('Describe the app in quotes.')
let surfaceId='maquette'
const piloter=process.argv[2]==='--piloter'
const {ALBERT_API_KEY}=process.env
const env={...environnement(),A2UI_BASE_PATH:base}
const {A2UI_DOSSIER,A2UI_SIMULATION,ALBERT_MODEL,ALBERT_BASE_URL,A2UI_MODEL,A2UI_BASE_URL,A2UI_API_KEY,A2UI_VISION,A2UI_TRANSCRIPTION_BASE_URL,A2UI_TRANSCRIPTION_MODEL,A2UI_TRANSCRIPTION_API_KEY,A2UI_IMAGES_BASE_URL,A2UI_IMAGES_MODEL,A2UI_IMAGES_API_KEY}=process.env
const dossier=A2UI_DOSSIER??'.atelier/'+port
if(!piloter){
  mkdirSync('.atelier',{recursive:true})
  const verrou='.atelier/lancement-'+port
  try{mkdirSync(verrou)}catch{throw Error('Lancement déjà en cours. Vérifiez '+verrou)}
  process.on('exit',()=>rmdirSync(verrou))
}
const executer=(cmd,args)=>execFileSync(cmd,args,{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000,maxBuffer:8000000}).trim()
function npm(...args){
  if(process.env.npm_execpath)return executer(process.execPath,[process.env.npm_execpath,...args])
  return executer('npm',args)
}
async function sonder(){
  const rep=await fetch(origine+'/atelier',{redirect:'error',signal:AbortSignal.timeout(2000)}).catch(e=>{
    if(e.cause?.code!=='ECONNREFUSED')throw Error('Port indisponible. Choisissez un autre A2UI_PORT.')
  })
  if(!rep)return
  const info=await rep.json().catch(()=>null)
  if(info?.atelier!=='a2dsfr.duo'||!info.conversation||info.profil!==profil(dossier))throw Error('Service incompatible. Choisissez un autre A2UI_PORT.')
  return info
}
let info=await sonder()
if(!info){
  if(piloter)throw Error('Démarrez npm run atelier sur ce port.')
  const prerequis=['agent-browser/bin/agent-browser.js','vite','@fontsource-variable/instrument-sans','@fontsource/dm-mono']
  if(prerequis.some(nom=>!existsSync('node_modules/'+nom)))npm('install','--ignore-scripts','--save-exact')
  npm('run','build')
  const serveur=spawn(process.execPath,['serveur.mjs','--conserver'],{
    detached:true,stdio:'ignore',env:{...env,A2UI_PORT:String(port),ALBERT_API_KEY,A2UI_DOSSIER,A2UI_SIMULATION,ALBERT_MODEL,ALBERT_BASE_URL,A2UI_MODEL,A2UI_BASE_URL,A2UI_API_KEY,A2UI_VISION,A2UI_TRANSCRIPTION_BASE_URL,A2UI_TRANSCRIPTION_MODEL,A2UI_TRANSCRIPTION_API_KEY,A2UI_IMAGES_BASE_URL,A2UI_IMAGES_MODEL,A2UI_IMAGES_API_KEY}
  })
  serveur.unref()
  for(let i=0;i<100&&!info&&serveur.exitCode===null;i++){
    await attendre(100)
    info=await sonder()
  }
  if(!info||serveur.exitCode!==null)throw Error('Échec du démarrage sur '+origine)
}

const {Client}=await import('@modelcontextprotocol/sdk/client/index.js')
const {StreamableHTTPClientTransport}=await import('@modelcontextprotocol/sdk/client/streamableHttp.js')
const client=new Client({name:'atelier',version:'1'})
await client.connect(new StreamableHTTPClientTransport(new URL(origine+'/mcp')))
const outils=(await client.listTools()).tools
async function appel(name,args={}){
  const outil=outils.find(o=>o.name===name)
  if(!outil)throw Error('Outil inconnu. Consultez npm run piloter.')
  const r=await client.callTool({name,arguments:outil.inputSchema.properties?.surfaceId&&!name.endsWith('_theme')?{surfaceId,...args}:args},undefined,{timeout:130000})
  if(r.isError)throw Error(r.content[0].text)
  return r.content.length===1&&r.content[0].type==='text'?JSON.parse(r.content[0].text):r.content
}
async function ouvrir(){
  // Un projet vide s'ouvre sur la page d'accueil, retirée par le serveur à la création de la première page.
  // Le projet est vide seulement s'il n'a aucune page : la page ouverte par défaut peut ne pas exister.
  const existant=await appel('lire_projet')
  if(!agent&&!existant.pages.length)await appel('reinitialiser_projet',{revision:existant.revision,action:'nouveau',confirmer:true})
  const ab=(...args)=>executer(process.execPath,[navigateur,'--session','a2dsfr-duo-'+port,...args])
  const liste=()=>JSON.parse(ab('tab','list','--json')).data.tabs
  const suffix=encodeURIComponent(surfaceId)+(agent?'&lang=en':'')
  const page=origine+'/?editeur&duo&surface='+suffix
  const micro=origine+'/?voix&duo&surface='+suffix
  const onglets=JSON.parse(ab('--headed','--args','--app='+page+',--disable-infobars','tab','list','--json')).data.tabs
  const principal=onglets.find(t=>t.url===page)
  const commande=onglets.find(t=>t.url===micro||t.url===micro+'&discussion')
  if(principal)ab('tab',principal.tabId)
  else if(commande){
    ab('tab',commande.tabId)
    ab('eval',`!!window.open(${JSON.stringify(page)},'_blank','popup=yes,resizable=yes,width='+
      Math.max(320,screenX-(screen.availLeft||0)-32)+',height='+(screen.availHeight-64)+
      ',left='+((screen.availLeft||0)+16)+',top='+((screen.availTop||0)+16))`)
    let retour
    for(let i=0;i<20&&!retour;i++){
      retour=liste().find(t=>t.url===page)
      if(!retour)await attendre(100)
    }
    if(!retour)throw Error('Réouverture de la maquette impossible.')
    ab('tab',retour.tabId)
  }else if(onglets.length===1&&onglets[0].url==='about:blank')ab('open',page)
  else ab('tab','new',page)
  ab('wait','.prototype .scene')
  if(!liste().some(t=>t.url===micro||t.url===micro+'&discussion')){
    ab('eval',`window.dispatchEvent(new Event('ouvrir-telecommande'))`)
  }
  for(let i=0;i<50;i++){
    const t=liste().find(t=>t.url===micro||t.url===micro+'&discussion')
    if(t){
      ab('tab',t.tabId)
      ab('wait','.prise')
      const etat=await appel('etat_telecommande')
      if(etat.connectee&&etat.statut){
        if(agent){
          await appel('commander_telecommande',{action:'Pages'})
          console.log('Preview and remote open · '+origine+'/mcp')
          return
        }
        console.log('Maquette ouverte',page,'\nTélécommande ouverte',micro,etat.onglet,etat.statut)
        console.log(A2UI_SIMULATION==='1'?'Simulation active.':info.modele+' · '+(info.vision?'Capture activée':'Texte seul')+(info.albert?' · Transcription configurée':' · Sans transcription'))
        console.log('MCP',origine+'/mcp','· Pour piloter ici, npm run piloter liste les outils puis npm run piloter -- nom_outil \'{}\' appelle le MCP sur maquette par défaut.')
        return
      }
    }
    await attendre(100)
  }
  throw Error('Télécommande introuvable. Autorisez les fenêtres et réessayez.')
}
try{
  if(piloter)console.log(JSON.stringify(process.argv[3]?await appel(process.argv[3],JSON.parse(process.argv[4]??'{}')):outils,null,2))
  else {
    if(agent){
      const {design,verify}=await import('./agent-cli.mjs')
      const {oeuvres}=await import('./catalogues/dsfr/page.mjs')
      if((await appel('lire_projet')).pages.length)throw Error('This project already has pages. Choose an unused A2UI_PORT for a new project.')
      console.log('Shape MCP · '+origine+'/mcp')
      await design(agent,origine+'/mcp',brief,oeuvres)
      surfaceId=await verify(appel)
    }
    await ouvrir()
  }
}finally{await client.close()}
