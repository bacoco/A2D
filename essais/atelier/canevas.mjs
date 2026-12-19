import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {essai} from './local.mjs'
import {verifierLiens} from './retouche-graphe.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const viewport={width:1280,height:850}
const navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH,chromiumSandbox:true})
const erreurs=[]
async function fenetre(){
  const p=await navigateur.newPage({viewport})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>erreurs.push(e.message))
  return p
}

// Compter les pages réellement montées, y compris au-delà du premier écran.
// Attendre les images et les polices visibles, puis deux cycles du navigateur.
async function rendu(p,n){
  await p.waitForFunction(n=>{
    if(n===0)return document.querySelectorAll('article .port-lien[data-principal=true]').length>=6
    const vignettes=[...document.querySelectorAll('.cadre-canevas')]
    if(vignettes.length!==n)return false
    const grille=document.querySelector('.grille-canevas').getBoundingClientRect()
    return vignettes.every(c=>{
      const r=c.getBoundingClientRect()
      // Ne pas demander le décodage à une fenêtre sur le point d’être démontée.
      const iframe=c.querySelector('iframe')
      if(r.bottom<grille.top||r.top>grille.bottom)return !iframe
      return iframe?.contentDocument?.querySelector('[data-surface] main')
    })
  },n)
  return p.evaluate(async()=>{
    const docs=[...document.querySelectorAll('iframe')].map(f=>f.contentDocument)
    await Promise.all([document,...docs].flatMap(d=>[d.fonts.ready,...Array.from(d.images,i=>i.decode())]))
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return docs.map(d=>d.querySelector('[data-surface]')?.dataset.surface).filter(Boolean)
  })
}
async function mesurer(url,n,vue){
  const p=await fenetre()
  let appels=0
  p.on('request',r=>{if(r.url()===url+'/outil')appels++})
  const canevas=vue==='canevas'
  await p.goto(url+'/?'+(canevas?'canevas&suivi':'carte&duo&surface=home'))
  await p.waitForFunction(n=>document.querySelectorAll('article').length===n,n)
  const vus=new Set(await rendu(p,canevas?n:0))
  const debut=await p.evaluate(()=>Math.round(performance.now()))
  const premier=appels
  let maximum=vus.size
  while(await p.evaluate(()=>{
    const g=document.querySelector('.grille-canevas,.plan-libre')
    const avant=g.scrollTop
    g.scrollTop+=g.clientHeight
    return avant!==g.scrollTop
  })){
    const visibles=await rendu(p,canevas?n:0)
    maximum=Math.max(maximum,visibles.length)
    visibles.forEach(id=>vus.add(id))
  }
  if(canevas){
    assert.equal(vus.size,n)
    if(n===20)assert.ok(maximum<n)
  }
  const total=await p.evaluate(()=>Math.round(performance.now()))
  console.log(vue,n,'ouverture_ms',debut,'appels_ouverture',premier,'total_ms',total,'appels_total',appels,'rendus',vus.size,'max_simultanes',maximum)
  await p.close()
}

async function connexion(url){
  const c=new Client({name:'second',version:'1'})
  await c.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp')))
  return {fermer:()=>c.close(),async lire(name,args={},erreur=false){
    const r=await c.callTool({name,arguments:args})
    assert.equal(!!r.isError,erreur,name)
    return JSON.parse(r.content[0].text)
  }}
}

async function concurrence(url,appel,p,editeur,tour){
  const debut=performance.now()
  let appels=0
  const compter=fn=>(...args)=>{appels++;return fn(...args)}
  const a=compter(appel)
  const second=await connexion(url)
  const b=compter(second.lire)
  const {pages}=await a('lire_canevas')
  const bouton=surfaceId=>({surfaceId,id:'action_0',champ:'libelle',auteur:'Dessin',version:pages.find(v=>v.id===surfaceId).version})
  const [un,deux]=await Promise.all([a('commencer_intervention',bouton('home')),b('commencer_intervention',bouton('sessions'))])
  await p.locator('.en-cours').nth(1).waitFor()
  const rival=await b('commencer_intervention',bouton('home'))
  assert.notEqual(un.intervention,rival.intervention)
  await a('publier_intervention',{...un,texte:'Séance '+tour})
  await b('publier_intervention',{...deux,texte:'Réserver '+tour})
  await p.getByText(/^Conflit/).waitFor()
  await p.frameLocator('iframe[title=home]').getByText('Séance '+tour,{exact:true}).waitFor()
  await b('publier_intervention',{...rival,texte:'Concurrence'},true)
  await b('abandonner_intervention',rival)
  await b('annuler_intervention',{...un,jeton:deux.jeton},true)
  await second.fermer()

  // Saisie dans l’éditeur natif pendant que le canevas est déconnecté.
  await p.context().setOffline(true)
  await p.getByText(/Hors ligne/).waitFor()
  assert.equal(await p.getByRole('button',{name:/Afficher dans la maquette/}).first().isDisabled(),true)
  const humain='Texte de la personne '+tour
  const intro=editeur.locator('[data-surface=home] [data-noeud=intro] p')
  await intro.dblclick()
  await editeur.locator('[contenteditable=plaintext-only]').waitFor()
  await editeur.keyboard.insertText(humain)
  await editeur.keyboard.press('Enter')
  await editeur.getByText(humain,{exact:true}).first().waitFor()
  await p.context().setOffline(false)
  await p.getByText(/Hors ligne/).waitFor({state:'hidden'})
  await p.frameLocator('iframe[title=home]').getByText(humain).waitFor()
  const retour=await connexion(url)
  const reconnecte=compter(retour.lire)
  await reconnecte('annuler_intervention',un)
  await p.frameLocator('iframe[title=home]').getByText(un.avant,{exact:true}).waitFor()
  const surface=async surfaceId=>(await reconnecte('lire_surface',{surfaceId})).components
  const home=await surface('home'),sessions=await surface('sessions')
  assert.equal(home.find(c=>c.id==='action_0').libelle,un.avant)
  assert.equal(home.find(c=>c.id==='intro').texte,humain)
  assert.equal(sessions.find(c=>c.id==='action_0').libelle,'Réserver '+tour)
  const liens=verifierLiens(plan.pages,await reconnecte('lire_parcours'),plan.liens)
  await reconnecte('annuler_intervention',deux)
  await retour.fermer()
  console.log('concurrence',tour,'ms',Math.round(performance.now()-debut),'appels_MCP',appels,'refus_attendus',2,'erreurs_cible',0,'saisie_intercalee',1,'corrections',0,'liens_conserves',liens)
}
try{
  await essai(async({url,appel})=>{
    console.log('Chromium',navigateur.version(),viewport.width,viewport.height)
    const telecommande=await fenetre()
    await telecommande.goto(url+'/?voix&duo&surface=home')
    await telecommande.getByRole('button',{name:'Pages',exact:true}).click()
    const ouverture=telecommande.waitForEvent('popup')
    await telecommande.getByRole('button',{name:/Voir les écrans/}).click()
    const p=await ouverture
    p.setDefaultTimeout(10000)
    p.on('pageerror',e=>erreurs.push(e.message))
    await p.getByText(/Ajoutez un écran/).waitFor()
    await appel('valider_plan',plan)
    await rendu(p,4)
    await p.getByRole('button',{name:/Afficher dans la maquette · Sessions/}).press('Enter')
    await p.locator('article[aria-current]').getByText('Sessions').waitFor()
    await p.setViewportSize({width:360,height:720})
    await p.getByRole('button',{name:'Grands aperçus'}).click()
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.getByRole('button',{name:/Afficher dans la maquette · Ink Club/}).click()
    await p.locator('article[aria-current]').getByText('Ink Club').waitFor()
    assert.equal((await appel('lire_projet')).active,'home')
    await p.setViewportSize(viewport)
    await p.getByRole('button',{name:'Grands aperçus'}).click()
    const editeur=await fenetre()
    await editeur.goto(url+'/?editeur&surface=home')
    await editeur.getByRole('button',{name:'Montrer',exact:true}).click()
    for(let i=1;i<=3;i++)await concurrence(url,appel,p,editeur,i)
    await editeur.close()
    await p.close()
    await telecommande.close()
    for(const n of [4,20]){
      if(n===20)await appel('valider_plan',{revision:1,liens:plan.liens,pages:Array.from({length:16},(_,i)=>
        ({id:'copie_'+i,nom:'Écran '+(i+5),copie:plan.pages[i%4].id}))})
      for(let i=1;i<=3;i++)for(const vue of ['vue-libre','canevas'])await mesurer(url,n,vue)
    }
    assert.deepEqual(erreurs,[])
    console.log('OK · état vide, clavier, souris, 360 et 1280 px, reconnexions, aucune erreur JS')
  })
}finally{await navigateur.close()}
