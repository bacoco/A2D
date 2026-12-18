import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,mkdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {wcagContrast} from 'culori'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16222',url='http://127.0.0.1:'+port
const preuves=resolve(process.env.SHAPE_MEDIA??'essais/opendesign')
const fixtures=fileURLToPath(new URL('../opendesign/paper/',import.meta.url))
await mkdir(preuves,{recursive:true})
const dossier=await mkdtemp(join(tmpdir(),'shape-opendesign-'))
let serveur,ferme,chrome
async function lancer(){
  serveur=spawn(process.execPath,['serveur.mjs','--conserver'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:dossier,A2UI_SIMULATION:'1',CHROME_PATH:process.env.CHROME_PATH??'/usr/bin/google-chrome'},stdio:['ignore','pipe','inherit']})
  ferme=once(serveur,'exit');assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),url)
}
async function arreter(){if(serveur?.exitCode===null&&!serveur.signalCode){serveur.kill();await ferme}}
async function appel(name,args={},erreur=false){
  const r=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})})
  const j=await r.json();assert.equal(!!j.isError,erreur,j.content[0].text);return JSON.parse(j.content[0].text)
}
const pages=()=>Promise.all(plan.pages.map(p=>appel('lire_surface',{surfaceId:p.id})))
try{
  await lancer();await appel('valider_plan',plan);await appel('piloter_page',{active:'home',mode:'Utiliser'})
  await appel('modifier_theme',{mode:'libre',light:{background:'#ffffff',foreground:'#222222',primary:'#000091','font-sans':'Geist, sans-serif'},dark:{background:'#161616',foreground:'#eeeeee',primary:'#aaaaee'}})
  await appel('modifier_theme',{surfaceId:'home',id:'action_0',light:{radius:'18px'},dark:{radius:'18px'}})
  const t0=await appel('lire_theme'),p0=await pages(),g0=await appel('lire_design'),l0=await appel('lire_parcours')
  chrome=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true})
  const contexte=await chrome.newContext({viewport:{width:1160,height:840}})
  const p=await contexte.newPage(),remote=await contexte.newPage();await p.goto(url+'/?editeur&duo&surface=home');await p.getByRole('button',{name:/^Continuer/}).click();await remote.goto(url+'/?voix&duo&surface=home')
  await remote.getByRole('button',{name:'Style',exact:true}).click();await remote.getByRole('button',{name:'Importer un design'}).click()
  await remote.getByRole('dialog',{name:'Importer un design'}).waitFor()
  if(process.env.SHAPE_AVANT){await remote.screenshot({path:join(preuves,'avant.png')});console.log('Avant : import depuis images, site ou maquette.');}
  else{
    const modal=remote.getByRole('dialog',{name:'Importer un design'})
    const ouvrir=async()=>{await remote.getByRole('button',{name:'Importer un design'}).click();await modal.waitFor()}
    const source=async()=>{await modal.getByRole('button',{name:'OpenDesign',exact:true}).click();await modal.locator('input[type=file]').setInputFiles(['manifest.json','tokens.css','DESIGN.md'].map(f=>join(fixtures,f)));await modal.getByText('Paper',{exact:true}).waitFor();await modal.getByText('Valeur différente dans DESIGN.md : #111111',{exact:true}).waitFor()}
    const comparer=async()=>{await modal.getByRole('button',{name:'Comparer sur la page active'}).click();await modal.getByAltText('Après · clair').waitFor({timeout:45000})}
    await source();await comparer();await modal.getByAltText('Après · clair').scrollIntoViewIfNeeded();await remote.screenshot({path:join(preuves,'apercu.png')});await modal.getByRole('button',{name:'Fermer',exact:true}).click()
    assert.deepEqual(await appel('lire_theme'),t0);assert.deepEqual(await pages(),p0);assert.deepEqual(await appel('lire_design'),g0)
    console.log('Renoncement : thème, guide et pages inchangés.')
    await ouvrir();await source()
    // Une édition concurrente du thème rend le jeton initial caduc.
    await appel('modifier_theme',{surfaceId:'sessions',id:'action_0',light:{radius:'22px'}})
    await modal.getByRole('button',{name:'Comparer sur la page active'}).click();await modal.getByRole('alert').waitFor()
    await modal.getByRole('button',{name:'Actualiser les valeurs'}).click();await modal.getByRole('alert').waitFor({state:'detached'})
    const avant=await appel('lire_theme');await comparer();await modal.getByRole('button',{name:'Appliquer à tout le projet'}).click()
    await modal.getByText('Charte OpenDesign appliquée.',{exact:true}).waitFor()
    const theme=await appel('lire_theme');assert.equal(theme.styles['*'].light.primary,'#8f5d24');assert.equal(theme.styles['*'].light['font-sans'],'Geist, sans-serif');assert.ok(wcagContrast(theme.styles['*'].light['muted-foreground'],theme.styles['*'].light.background)>=4.5)
    assert.deepEqual(theme.styles['*'].dark,{...avant.styles['*'].light,...avant.styles['*'].dark});assert.deepEqual(theme.styles['home/action_0'],t0.styles['home/action_0']);assert.deepEqual(theme.styles['sessions/action_0'],avant.styles['sessions/action_0'])
    const bouton=p.getByRole('button',{name:'Choose a session'});await bouton.waitFor();await p.waitForFunction(()=>getComputedStyle(document.querySelector('[data-noeud="action_0"] button')).backgroundColor==='rgb(143, 93, 36)')
    const style=await bouton.evaluate(e=>({fond:getComputedStyle(e).backgroundColor,rayon:getComputedStyle(e).borderRadius,police:getComputedStyle(e).fontFamily}));assert.equal(style.rayon,'18px');assert.match(style.police,/Geist/);console.log('Page appliquée',style)
    await p.bringToFront();await p.screenshot({path:join(preuves,'apres.png')})
    assert.deepEqual(await appel('lire_parcours'),l0);assert.deepEqual(await pages(),p0);assert.match((await appel('lire_design')).design,/#8f5d24/)
    await modal.getByRole('button',{name:'Fermer',exact:true}).click()
    await contexte.close();await arreter();await lancer()
    assert.deepEqual(await appel('lire_theme'),theme)
    const charte=await appel('lire_charte'),edition=await appel('editer_charte',{version:charte.active});assert.equal(edition.opendesign.nom,'Paper')
    await appel('retoucher',{surfaceId:'home',id:'action_0',proprietes:{libelle:'Choisir une séance'}});assert.match((await appel('lire_design')).design,/#8f5d24/)
    await appel('restaurer_charte',{revision:(await appel('lire_charte')).revision});const restaure=await appel('lire_theme');assert.deepEqual(restaure.styles,avant.styles);assert.equal(restaure.mode,avant.mode);assert.deepEqual((await appel('lire_parcours')).map(({nom,...l})=>l),l0.map(({nom,...l})=>l))
    console.log('Réouverture, guide de style, exception, six liens et annulation vérifiés.')
  }
}finally{await chrome?.close();await arreter();await rm(dossier,{recursive:true,force:true})}
