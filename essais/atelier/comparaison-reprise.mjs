import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {avecServeur} from './client-mcp.mjs'

// Les réponses du modèle sont simulées. Les lots, les rendus et la sélection passent par Shape.
const colonne=(largeur,...blocs)=>({largeur,blocs})
const A={resume:'Lecture continue',lignes:[[colonne(12,'titre','intro','action_0')]]}
const B={resume:'Action à droite',lignes:[[colonne(8,'titre','intro'),colonne(4,'action_0')]]}
const C={resume:'Action au centre',alignement:'centre',lignes:[[colonne(12,'titre')],[colonne(12,'action_0','intro')]]}
const modele=createServer(async(req,res)=>{
  let corps=''
  for await(const b of req)corps+=b
  const p=corps.includes('Fais ressortir la hiérarchie visuelle.')?C:corps.includes('Facilite l’accès aux actions.')?B:A
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(p)}}]}))
}).listen(5188,'127.0.0.1')
await once(modele,'listening')
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH,chromiumSandbox:true})
try{
  const base=process.env.A2UI_BASE_PATH??'/shape/'
  await avecServeur(async({appel,url})=>{
    const surfaceId='vente'
    await appel('valider_plan',{revision:0,pages:[{id:surfaceId,nom:'Atelier',description:'Une réservation simple pour découvrir les ateliers.',boutons:['Envoyer']}],liens:[]})
    await appel('piloter_page',{active:surfaceId,mode:'Utiliser'})
    const lire=()=>appel('lire_surface',{surfaceId})
    const avant=await lire()
    const p=await chrome.newPage({viewport:{width:1456,height:948}})
    p.setDefaultTimeout(10500)
    const photo=async nom=>{if(process.env.SHAPE_MEDIA)await p.screenshot({path:join(process.env.SHAPE_MEDIA,nom+'.png')})}
    const maquette=p.frameLocator('iframe[title="Maquette"]')
    const telecommande=p.frameLocator('iframe[title="Télécommande"]')
    const cle='shape:variantes:'+base.slice(0,-1)+':'+surfaceId
    const lot=()=>p.evaluate(cle=>localStorage.getItem(cle),cle)
    let lectures=0,generations=0,incident=0
    await p.route(url+'llm',route=>{
      const a=route.request().postDataJSON()
      if(a.name==='proposer_variantes')generations++
      if(a.name==='lire_variantes'){
        lectures++
        if(incident)return route.fulfill({status:incident})
      }
      return route.continue()
    })
    await p.goto(url)
    await maquette.getByRole('button',{name:/Ouvrir le canevas/}).first().click()
    await maquette.locator('.plan-libre article').first().getByRole('button',{name:/Afficher/}).click()
    await maquette.locator('.scene [data-surface]').first().waitFor()
    const proposer=telecommande.getByRole('button',{name:'Proposer 3 variantes'})
    await proposer.waitFor()
    // Comme après redémarrage, la référence existe encore dans le navigateur, le lot est absent du serveur.
    await p.addInitScript(cle=>{
      if(top===window){
        localStorage.setItem(cle,crypto.randomUUID())
        localStorage.setItem(cle+'2','autre page')
      }
    },cle)
    await p.reload()
    const avis=maquette.getByText(/comparaison a expiré/i)
    await maquette.getByText(/comparaison a expiré|Comparaison inaccessible/i).first().waitFor().catch(async e=>{
      console.log('Lectures',lectures,'lot résiduel',!!await lot())
      await photo('erreur');throw e
    })
    await maquette.locator('.scene [data-surface]').first().waitFor()
    await photo('reprise')
    assert.equal(await lot(),null,'La référence périmée continue de bloquer la maquette')
    await avis.waitFor()
    await proposer.waitFor()
    assert.equal(await maquette.locator('.comparateur[open]').count(),0)
    assert.equal(await p.evaluate(cle=>localStorage.getItem(cle+'2'),cle),'autre page')
    assert.equal(generations,0)
    assert.deepEqual(await lire(),avant)
    console.log('Comparaison expirée retirée, autre page et maquette préservées, aucune génération automatique.')
    await maquette.getByRole('button',{name:'Fermer le message'}).click()
    await avis.waitFor({state:'hidden'})
    const ancien=lectures
    incident=503
    await proposer.click()
    const attente=maquette.getByText(/Nouvelle tentative automatique/i)
    await attente.waitFor()
    const nouveau=await lot()
    assert(nouveau)
    assert.equal(lectures,ancien+1)
    incident=401
    await maquette.getByRole('link',{name:/Reconnectez-vous/}).waitFor()
    assert.equal(await lot(),nouveau)
    incident=0
    const agrandir=lettre=>maquette.getByRole('button',{name:'Agrandir '+lettre,exact:true})
    for(const lettre of ['A','B','C'])await agrandir(lettre).locator('img').waitFor({timeout:95000})
    assert.equal(await lot(),nouveau)
    assert.equal(generations,1)
    console.log('HTTP 503 puis 401, même comparaison restaurée, trois aperçus rendus.')
    await photo('variantes')
    await telecommande.getByRole('button',{name:'Pages',exact:true}).click()
    await maquette.locator('.plan-libre article').first().waitFor()
    await maquette.locator('dialog.comparateur[open]').waitFor({state:'hidden',timeout:3000})
    assert.equal(await lot(),nouveau)
    await maquette.locator('.plan-libre article').first().getByRole('button',{name:/Afficher/}).click()
    await agrandir('B').locator('img').waitFor()
    assert.equal(await lot(),nouveau)
    assert.equal(generations,1)
    console.log('Pages accessible pendant la comparaison. Retour sur le même lot sans nouvelle génération.')
    const donnees=await appel('lire_variantes',{surfaceId,lot:nouveau})
    const id=donnees.propositions.find(c=>c.lettre==='B').id
    const proposition=await appel('apercu_variante',{id})
    await agrandir('B').click()
    const cadre=maquette.locator('iframe[title="Tester la proposition"]')
    await cadre.waitFor()
    await cadre.contentFrame().locator('main h1').first().waitFor()
    assert.equal(await cadre.contentFrame().locator('iframe').count(),0)
    assert.deepEqual(await lire(),avant)
    await photo('agrandie')
    await maquette.getByRole('button',{name:'Choisir B',exact:true}).click()
    await proposer.waitFor()
    assert.equal(await lot(),null)
    assert.deepEqual((await lire()).components,proposition.components)
    assert.notDeepEqual((await lire()).components,avant.components)
    console.log('B agrandie sans télécommande dans l’aperçu, originale intacte jusqu’au choix, B appliquée.')
  },{env:{A2UI_BASE_PATH:base,A2UI_PUBLIC_ORIGIN:'https://shape.example.invalid',A2UI_VISION:'1'}})
}finally{await chrome.close();modele.close()}
