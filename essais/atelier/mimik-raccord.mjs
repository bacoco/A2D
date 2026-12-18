// Rejouer les clics Mimik en conservant les identifiants de Shape et vérifier l'instantané exporté.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {setTimeout as attendre} from 'node:timers/promises'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16202',url='http://127.0.0.1:'+port
const fichiers=['essais/mimik/parcours-1.html','essais/mimik/parcours-1.mimik']
const empreintes=()=>Promise.all(fichiers.map(async f=>createHash('sha256').update(await readFile(f)).digest('hex')))
const serveur=spawn(process.execPath,['serveur.mjs'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:'',A2UI_SIMULATION:'1'},stdio:['ignore','pipe','inherit']})
const ferme=once(serveur,'exit')
let navigateur
async function appel(name,args={}){
  const r=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})})
  const j=await r.json();assert.ok(!j.isError,j.content[0].text);return JSON.parse(j.content[0].text)
}
try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),url)
  const avant=await empreintes()
  await appel('valider_plan',plan)
  await appel('piloter_page',{active:'home',mode:'Utiliser'})
  navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true})
  const page=await navigateur.newPage({viewport:{width:1160,height:840}})
  await page.addInitScript(()=>document.addEventListener('click',e=>{
    const cible=e.target.closest('[data-noeud]')
    const enfant=e.target.closest('[data-enfant]')
    if(cible)sessionStorage.setItem('mimikClic',JSON.stringify({element:enfant&&cible.contains(enfant)?enfant.dataset.enfant:cible.dataset.noeud,balise:e.target.tagName}))
  },true))
  await page.goto(url+'/?editeur&duo&surface=home')
  await page.getByRole('button',{name:/^Continuer/}).click()
  const parcours=await appel('lire_parcours')
  for(const [nom,destination] of [['Choose a session','sessions'],['Continue to sign-up','signup'],['Confirm booking','confirmation'],['Back to Ink Club','home'],['Choose a session','sessions'],['Continue to sign-up','signup'],['Change session','sessions'],['Back','home']]){
    const source=(await appel('lire_projet')).active
    const bouton=page.getByRole('button',{name:nom});await bouton.scrollIntoViewIfNeeded()
    const version=(await appel('lire_contexte',{surfaceId:source})).version
    const revision=(await appel('lire_projet')).revision
    // Cliquer sur le rectangle du texte, y compris si le libellé est dans un descendant du bouton.
    const point=await bouton.evaluate((el,texte)=>{
      const parcours=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
      for(let noeud=parcours.nextNode();noeud;noeud=parcours.nextNode()){
        const debut=noeud.textContent.indexOf(texte)
        if(debut<0)continue
        const r=document.createRange();r.setStart(noeud,debut);r.setEnd(noeud,debut+texte.length)
        const cadre=r.getBoundingClientRect();return {x:cadre.x+cadre.width/2,y:cadre.y+cadre.height/2}
      }
      throw Error('Libellé du bouton absent')
    },nom)
    await page.evaluate(()=>sessionStorage.removeItem('mimikClic'))
    await page.mouse.click(point.x,point.y)
    const clic=JSON.parse(await page.evaluate(()=>sessionStorage.getItem('mimikClic')))
    assert.ok(clic,'Aucun clic enregistré dans la maquette')
    assert.ok(parcours.some(l=>l.source===source&&l.element===clic.element&&l.destination===destination))
    const limite=Date.now()+10000
    let observe
    do{observe=(await appel('lire_projet')).active;if(observe!==destination)await attendre(100)}while(observe!==destination&&Date.now()<limite)
    assert.equal(observe,destination)
    await page.locator(`[data-surface="${destination}"]`).waitFor()
    console.log(JSON.stringify({nom,source,...clic,destination:observe,revision,version,url:page.url()}))
  }
  await appel('retoucher',{surfaceId:'home',id:'action_0',proprietes:{libelle:'Choisir un atelier'}})
  assert.equal((await appel('lire_surface',{surfaceId:'home',id:'action_0'})).components[0].libelle,'Choisir un atelier')
  assert.deepEqual(await empreintes(),avant)
  assert.match(await readFile(fichiers[0],'utf8'),/Choose a session/)
  console.log('Bouton retouché dans Shape ; empreintes des deux exports du premier guide inchangées',avant)
}finally{
  await navigateur?.close()
  if(serveur.exitCode===null&&!serveur.signalCode)serveur.kill()
  await ferme
}
