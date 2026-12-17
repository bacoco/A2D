import assert from 'node:assert/strict'
import {once} from 'node:events'
import {clientLocal,http} from '../../packages/mcp/http.mjs'
import {retouches} from '../../packages/mcp/retouche.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {rendusTemporaires} from '../../packages/llm/rendu.mjs'
import {ouvrirVue} from '../../packages/rendu/vue.mjs'
import {champRetouchable} from '../../catalogues/dsfr/retouche.mjs'
import {nouvellePage,navigable} from '../../catalogues/dsfr/page.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {essai} from './local.mjs'
import {avecChrome} from '../../packages/charte/mesure.mjs'
import {mesurerElement} from '../../packages/mcp/inspection.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const env={HOME:process.env.HOME,CHROME_PATH:process.env.CHROME_PATH}
const contextes=['390 light','1440 light','390 dark','1440 dark']
const resumer=(id,fiche)=>{
  assert.deepEqual(fiche.mesures.map(m=>m.largeur+' '+m.aspect),contextes)
  for(const {rendu:r} of fiche.mesures){
    assert.ok(r.largeur>0&&r.hauteur>0&&r.marge&&r.police&&r.interligne)
  }
  console.log(id,fiche.mesures.map(({rendu:r})=>[r.balise,r.largeur,r.taille,r.rayon].join(' ')).join(' / '))
}

await essai(async({appel,creer,url})=>{
  await creer()
  await appel('modifier_theme',{surfaceId:undefined,mode:'libre',light:{radius:'3px'}})
  await appel('modifier_theme',{id:'b_valider',light:{radius:'21px'},dark:{radius:'14px'}})
  await appel('modifier_theme',{id:'champ',light:{radius:'9px'}})
  const etat=async()=>Promise.all(['lire_surface','versions','lire_theme','lire_proposition'].map(n=>appel(n)))
  const {proposition}=await appel('proposer_modifications',{version:1,operations:[
    {operation:'retoucher',id:'carte',proprietes:{lien:'#aide',titre:'Une aide'}}]})
  const avant=await etat()
  const lire=async id=>{
    const f=(await appel('inspecter_element',{id})).avant
    resumer(id,f)
    return f
  }
  console.log('MCP sans chatbot · '+contextes.join(' / '))
  const bouton=await lire('b_valider')
  assert.equal(bouton.action,'valider')
  assert.equal(bouton.parent,'groupe')
  assert.equal(bouton.variables.dark.find(v=>v.nom==='radius').portee,'ecran/b_valider')
  assert.deepEqual(bouton.mesures.map(m=>m.rendu.rayon),['21px','21px','14px','14px'])
  assert.equal(bouton.mesures[0].rendu.variables.radius,'3px')
  console.log('Bouton du groupe · variable locale 21px, variable CSS héritée 3px, arrondi rendu 21px.')
  assert.notEqual(bouton.mesures[0].rendu.fond,bouton.mesures[2].rendu.fond)
  const titre=await lire('titre')
  assert.equal(titre.mesures[0].rendu.balise,'h1')
  assert.notEqual(titre.mesures[0].rendu.largeur,titre.mesures[1].rendu.largeur)
  const champ=await lire('champ')
  assert.equal(champ.mesures[2].rendu.balise,'input')
  assert.equal(champ.mesures[2].rendu.variables.radius,'9px')
  assert.ok(!JSON.stringify(champ).includes('Ada'))
  const grille=await appel('inspecter_element',{id:'grille',proposition})
  assert.deepEqual(grille.alertes,[])
  assert.ok(grille.avant.mesures.every(m=>!m.rendu.lien))
  assert.ok(grille.apres.mesures.every(m=>!m.rendu.lien))
  console.log('La grille ne reprend pas le lien de la carte enfant.')
  const groupe=await lire('groupe')
  assert.deepEqual(groupe.enfants,['b_valider','b_brouillon','b_annuler'])
  await avecChrome(async chrome=>{
    const page=await chrome.newPage({viewport:{width:1440,height:940}})
    page.setDefaultTimeout(16000)
    await page.goto(url+'/?editeur')
    const comparer=page.getByRole('button',{name:'Comparer le rendu'})
    const lecture=page.waitForResponse(r=>r.request().postData()?.includes('inspecter_element'))
    await comparer.press('Enter')
    const r=JSON.parse((await (await lecture).json()).content[0].text)
    assert.equal(r.surfaceId,'ecran')
    assert.equal(r.id,'carte')
    assert.ok(r.apres)
    resumer('carte',r.avant)
    resumer('carte proposée',r.apres)
    assert.equal(r.avant.mesures[0].rendu.lien,'#notice')
    assert.equal(r.apres.mesures[0].rendu.lien,'#aide')
    const dialog=page.getByRole('dialog',{name:'Rendu de carte'})
    await dialog.getByText('La destination change.').waitFor()
    await dialog.getByText('1440 px · Sombre').click()
    assert.equal(await dialog.getByText('1440 px · Sombre').getAttribute('aria-pressed'),'true')
    if(process.env.SHAPE_MEDIA)await page.screenshot({path:process.env.SHAPE_MEDIA+'/carte.png'})
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    assert.deepEqual(await etat(),avant)
    console.log('Éditeur · lien de carte modifié signalé, clavier et souris, aucune mutation.')
    const demande=page.waitForRequest(r=>r.postData()?.includes('inspecter_element'))
    await comparer.click()
    await demande
    const concurrence=await appel('inspecter_element',{id:'titre'},true)
    assert.match(concurrence.erreur.message,/en cours/)
    await appel('modifier_theme',{id:'champ',light:{radius:'11px'}})
    await dialog.getByText(/thème a changé/).waitFor()
    await dialog.getByText('Réessayer').click()
    await dialog.getByText('La destination change.').waitFor()
    console.log('Mesure simultanée refusée, thème concurrent signalé, nouvelle mesure réussie.')
    await page.setContent('<section data-surface><div data-noeud="test"><p style="width:1600px;height:10px;overflow:hidden">Première ligne<br>Seconde ligne</p></div></section>')
    const test=await page.evaluate(mesurerElement,{id:'test',noms:[]})
    assert.ok(test.alertes.some(a=>a.includes('texte')))
    assert.ok(test.alertes.some(a=>a.includes('déborde')))
    console.log('Cas forcé · '+test.alertes.join(' '))
  },{local:true})
  await appel('rejeter_modifications',{proposition,version:1,indices:[0]})
  assert.match((await appel('inspecter_element',{id:'carte',proposition},true)).erreur.message,/Aucun changement/)
},env)

// Le test emploie Playwright aussi pour les deux vignettes de la retouche existante.
// Cette substitution est locale au test. Elle ne modifie pas la voie de capture de serveur.mjs.
await avecChrome(async chrome=>{
  const o={doc,coeur:new Coeur(doc),exemples:{},nouvellePage,navigable,champRetouchable}
  o.rendus=rendusTemporaires(async({surfaceId,essai,cible})=>{
    const p=await chrome.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'})
    try{
      await ouvrirVue(p,o.urlLocale,o.urlLocale+'?capture='+surfaceId+'&essai='+essai,essai)
      await p.waitForSelector('style[data-theme-prototype]',{state:'attached'})
      const bouton=p.locator('[data-noeud="'+cible+'"] button')
      const png=(await bouton.screenshot()).toString('base64')
      const rayon=await bouton.evaluate(b=>getComputedStyle(b).borderRadius)
      return {data:png,defauts:[],cible:{png,rayon,texte:await bouton.innerText()}}
    }finally{await p.close()}
  })
  o.retouches=retouches(o)
  const client=await clientLocal(o)
  const serveur=http(o,client).listen(Number(process.env.PORT_ESSAI??5291)+1,'127.0.0.1')
  async function appel(name,args={}){
    const r=await client.callTool({name,arguments:args})
    assert.ok(!r.isError,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  try{
    await once(serveur,'listening')
    await appel('valider_plan',plan)
    await appel('piloter_page',{active:'home',mode:'Montrer'})
    const page=await chrome.newPage({viewport:{width:390,height:900}})
    page.setDefaultTimeout(16000)
    await page.addInitScript(()=>sessionStorage.setItem('microCoupe','1'))
    await page.goto(o.urlLocale+'?voix&duo&surface=home')
    await page.locator('button[aria-label="Édition"]').click()
    assert.equal(await page.locator('.inspecter-rendu').count(),0)
    await page.locator('[data-structure="action_0"]').click()
    await page.getByRole('button',{name:'Inspecter le rendu'}).click()
    const dialog=page.getByRole('dialog',{name:'Rendu de action_0'})
    await dialog.getByText('Dimensions').waitFor()
    assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true)
    assert.equal(await dialog.getByText('sessions',{exact:true}).count(),1)
    if(process.env.SHAPE_MEDIA)await page.screenshot({path:process.env.SHAPE_MEDIA+'/bouton.png'})
    await dialog.getByRole('button',{name:'Fermer'}).press('Enter')
    await dialog.waitFor({state:'hidden'})
    console.log('Télécommande de 390 px · bouton sans sélection absent, destination sessions, fermeture au clavier.')
    const avant=structuredClone([o.coeur.exporter(),o.theme,o.projet])
    const {cible}=await appel('lire_selection')
    await appel('proposer_retouche',{cible,texte:'Découvrir',rayon:18})
    const retouche=page.locator('dialog.retouche')
    await retouche.getByText('Comparer le rendu').click()
    await dialog.getByText('18px',{exact:true}).waitFor()
    await dialog.getByText('Découvrir',{exact:true}).waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    assert.ok(await retouche.isVisible())
    await retouche.getByText('Rejeter').click()
    await retouche.waitFor({state:'hidden'})
    assert.deepEqual([o.coeur.exporter(),o.theme,o.projet],avant)
    console.log('Retouche · vignettes Playwright, arrondi proposé de 18 px, Échap conserve la décision, rejet sans mutation.')
  }finally{
    serveur.close()
    serveur.closeAllConnections()
    await client.close()
  }
},{local:true})
