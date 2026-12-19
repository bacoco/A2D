import {verifierLiens} from './retouche-graphe.mjs'
import {chromium} from 'playwright-core'
import {mkdtemp,mkdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import plan from '../../examples/ink-club.json' with {type:'json'}

const dir=resolve(process.env.SHAPE_MEDIA??'essais/retouche-local')
await mkdir(dir,{recursive:true})
const data=await mkdtemp(join(tmpdir(),'retouche-'))
const port='15342',base='http://127.0.0.1:'+port
let serveur,navigateur
async function lancer(){
  serveur=spawn(process.execPath,['serveur.mjs','--conserver'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:data,A2UI_SIMULATION:'1'},stdio:['ignore','pipe','inherit']})
  const r=await Promise.race([once(serveur.stdout,'data'),once(serveur,'exit')])
  assert.equal(String(r[0]).trim(),base)
}
async function fermer(){
  if(serveur?.exitCode===null&&!serveur.signalCode){const fin=once(serveur,'exit');serveur.kill();await fin}
}
async function appel(name,args={}){
  const rep=await fetch(base+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})})
  const r=await rep.json()
  assert.ok(!r.isError,r.isError?r.content[0].text:name)
  return JSON.parse(r.content[0].text)
}
const lire=()=>Promise.all(plan.pages.map(p=>appel('lire_surface',{surfaceId:p.id})))
async function versions(etape){
  const {version,revision}=await appel('lire_contexte',{surfaceId:'home'})
  const {libelle}=(await appel('lire_surface',{surfaceId:'home',id:'action_0'})).components[0]
  const t=await appel('lire_theme')
  console.log(JSON.stringify({etape,version,revision,libelle,revisionTheme:t.revision,rayonDemande:t.styles['home/action_0']?.light?.radius}))
}
const graphe=async()=>assert.equal(verifierLiens(plan.pages,await appel('lire_parcours'),plan.liens),6)
const outil=(mode,active='home')=>appel('piloter_page',{active,mode})
const boutonParId=id=>'[data-noeud="'+id+'"] button,button[data-enfant="'+id+'"]'
const element=boutonParId('action_0')
const attendre=async f=>{
  const fin=Date.now()+10000
  while(!await f()){assert.ok(Date.now()<fin,'État attendu absent');await new Promise(ok=>setTimeout(ok,100))}
}
const valide=async p=>{await p.getByRole('button',{name:/Continuer la dernière page/}).click();await p.locator(element).waitFor()}
try{
  await lancer()
  await appel('valider_plan',plan)
  await outil('Montrer')
  const avant=await lire()
  navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true})
  const ctx=await navigateur.newContext({locale:'fr-FR'})
  await ctx.addInitScript(()=>sessionStorage.setItem('microCoupe','1'))
  const p=await ctx.newPage(),t=await ctx.newPage()
  const capture=async(p,nom)=>{await p.bringToFront();await p.screenshot({path:join(dir,nom+'.png')})}
  await p.setViewportSize({width:1440,height:940})
  await t.setViewportSize({width:390,height:900})
  await p.goto(base+'/?editeur&duo&surface=home')
  await valide(p)
  await t.goto(base+'/?voix&duo&surface=home')
  await t.locator('button[aria-label="Édition"]').click()
  await t.locator('[data-structure="action_0"]').click()
  await attendre(async()=> (await appel('lire_contexte',{surfaceId:'home'})).selection[0]?.id==='action_0')
  await capture(p,'avant')
  await capture(t,'selection')
  await versions('sélection')
  const selection=()=>appel('lire_selection')
  async function proposer(){
    const c=await selection()
    assert.equal(c.avant.texte,'Choose a session')
    const r=await appel('proposer_retouche',{cible:c.cible,texte:'Choisir un atelier',rayon:18})
    assert.equal(r.apres.rayon,'18px')
    await t.locator('dialog.retouche img').last().waitFor()
    await capture(t,'decision')
    await versions('proposition')
    assert.deepEqual(await lire(),avant)
    await graphe()
  }
  await proposer()
  await t.getByRole('button',{name:'Rejeter'}).press('Enter')
  await t.locator('dialog.retouche').waitFor({state:'detached'})
  assert.deepEqual(await lire(),avant)
  assert.equal((await appel('lire_theme')).mode,'officiel')
  await versions('rejet')
  await proposer()
  await t.getByRole('button',{name:'Appliquer',exact:true}).click()
  await t.locator('dialog.retouche').waitFor({state:'detached'})
  await versions('application')
  const attendu=structuredClone(avant)
  attendu[0].components.find(c=>c.id==='action_0').libelle='Choisir un atelier'
  assert.deepEqual(await lire(),attendu)
  await graphe()
  await outil('Utiliser')
  await t.close()
  await p.close()
  await fermer()
  await lancer()
  assert.deepEqual(await lire(),attendu)
  await graphe()
  await versions('réouverture')
  const rendu=await ctx.newPage()
  rendu.on('pageerror',e=>console.log('erreur',e.message.slice(0,160)))
  await outil('Utiliser')
  await rendu.goto(base+'/?editeur&duo&surface=home')
  await valide(rendu)
  async function verifier(page){
    const cible=rendu.locator(element)
    const texte=attendu.find(s=>s.surfaceId===page).components.find(c=>c.id==='action_0').libelle
    const rayon=page==='home'?'18px':'0px'
    try{
      await attendre(async()=>await cible.evaluateAll((elements,{texte,rayon,page})=>{
        const bouton=elements[0]
        return elements.length===1&&bouton.isConnected&&bouton.innerText===texte&&
          bouton.closest('[data-surface]')?.getAttribute('data-surface')===page&&
          getComputedStyle(bouton).borderRadius===rayon&&bouton.scrollWidth<=bouton.clientWidth+1&&
          bouton.getBoundingClientRect().right<=innerWidth+1
      },{texte,rayon,page}))
    }catch(e){await capture(rendu,'blocage');console.log(page,await rendu.locator('body').innerText().then(s=>s.slice(0,160)));throw e}
  }
  for(const width of [390,1440]){
    await rendu.setViewportSize({width,height:940})
    await outil('Utiliser')
    await verifier('home')
    const bouton=rendu.locator(element)
    for(let i=0;i<20;i++){
      await rendu.keyboard.press('Tab')
      if(await bouton.evaluate(b=>b===document.activeElement))break
    }
    assert.ok(await bouton.evaluate(b=>b===document.activeElement),'Bouton inaccessible par Tab')
    const focus=await bouton.evaluate(b=>{const s=getComputedStyle(b);return b.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0})
    assert.ok(focus,'Indicateur de focus absent')
    await capture(rendu,'focus-'+width)
    await rendu.keyboard.press('Enter')
    await attendre(async()=>(await appel('lire_projet')).active==='sessions')
    await verifier('sessions')
    for(const {source,element:id,destination} of plan.liens){
      console.log(width,source,id,destination)
      await outil('Utiliser',source)
      await verifier(source)
      await rendu.locator(boutonParId(id)).click()
      await attendre(async()=>(await appel('lire_projet')).active===destination)
      await verifier(destination)
    }
    console.log(width,'px · six liens, trois homonymes, focus et Entrée vérifiés')
  }
  await outil('Montrer')
  const autre={surfaceId:'sessions',id:'action_0',proprietes:{libelle:'Autre changement'}}
  await appel('retoucher',autre)
  const {annulation}= (await appel('lire_projet')).retouche
  await appel('annuler_retouche',{proposition:annulation})
  avant[1].components.find(c=>c.id==='action_0').libelle=autre.proprietes.libelle
  assert.deepEqual(await lire(),avant)
  assert.equal((await appel('lire_theme')).mode,'officiel')
  await graphe()
  await attendre(async()=>await rendu.locator(element).innerText()==='Choose a session')
  await versions('annulation')
  await capture(rendu,'annulation')
  console.log('Rejet, application, redémarrage, annulation ciblée et conservation de l’autre retouche vérifiés')
}finally{
  await navigateur?.close()
  await fermer()
  await rm(data,{recursive:true,force:true})
}
