// Après npm run build. Seules les réponses de /conversation sont simulées.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import plan from '../../examples/ink-club.json' with {type:'json'}
import {essai} from './local.mjs'

await essai(async({url,appel})=>{
  await appel('valider_plan',plan)
  await appel('piloter_page',{active:'home',mode:'Montrer'})
  const surfaceId='home',id='action_0'
  const {version,revision}=await appel('lire_contexte',{surfaceId})
  await appel('enregistrer_contexte',{surfaceId,version,revision,selection:[{id}]})
  const {espace}=await appel('lire_projet')
  const cibleAttendue={apercu:true,cible:id,surfaceId,contexteApercu:{version,revision:revision+1,espace}}
  const avant=await appel('lire_surface',{surfaceId})
  const nav=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true})
  try{
    const page=await nav.newPage({locale:'fr-FR',viewport:{width:390,height:900}})
    await page.addInitScript(()=>sessionStorage.setItem('microCoupe','1'))
    const demandes=[],autres=[]
    page.on('request',r=>{
      if(r.url()===url+'/llm')autres.push(r.postDataJSON().name)
    })
    await page.route(url+'/conversation',route=>{
      const {demande,apercu,cible,surfaceId,contexteApercu}=route.request().postDataJSON()
      demandes.push({demande,apercu,cible,surfaceId,contexteApercu})
      const refus=[1,3,5].includes(demandes.length)
      return route.fulfill({json:refus?{texte:'Réessayez la demande.',modifie:false}:
        {texte:'Proposition simulée.',modifie:false,proposition:'essai'}})
    })
    await page.goto(url+'/?voix&duo&surface=home')
    const saisie=page.locator('.conversation textarea')
    const bouton=page.getByRole('button',{name:'Prévisualiser',exact:true})
    await bouton.waitFor()
    assert.ok(await bouton.isDisabled())
    const demande='Renomme-le « Choisir un atelier »'
    await saisie.fill(demande)
    await bouton.click()
    await page.getByText('Réessayez la demande.',{exact:true}).first().waitFor()
    assert.equal(await saisie.inputValue(),demande)
    assert.deepEqual(demandes,[{demande,...cibleAttendue}])
    // Entrée après un refus ne doit pas transformer la proposition en écriture.
    await page.reload()
    await bouton.waitFor()
    assert.equal(await saisie.inputValue(),demande)
    await saisie.press('Enter')
    await page.getByText('Proposition simulée.',{exact:true}).first().waitFor()
    assert.deepEqual(demandes[1],{demande,...cibleAttendue})
    await page.setViewportSize({width:960,height:900})
    const suite='Renomme-le « Trois variantes »'
    // Corriger le texte après un refus ne bascule pas vers le comparateur.
    await saisie.fill('Renomme-le « Trois variante »')
    await bouton.click()
    await page.getByText('Réessayez la demande.',{exact:true}).nth(1).waitFor()
    await saisie.press('End')
    await saisie.press('ArrowLeft')
    await saisie.press('ArrowLeft')
    await saisie.press('s')
    assert.equal(await saisie.inputValue(),suite)
    await saisie.press('Enter')
    await page.getByText('Proposition simulée.',{exact:true}).nth(1).waitFor()
    assert.deepEqual(demandes.slice(2),[{demande:'Renomme-le « Trois variante »',...cibleAttendue},{demande:suite,...cibleAttendue}])
    assert.equal(await saisie.inputValue(),'')
    await saisie.fill(suite)
    await bouton.click()
    await page.getByText('Réessayez la demande.',{exact:true}).nth(2).waitFor()
    assert.deepEqual(demandes[4],{demande:suite,...cibleAttendue})
    // Effacer un brouillon refusé permet de saisir une nouvelle édition ordinaire.
    await saisie.fill('')
    const ordinaire='Renomme-le « Réserver »'
    await saisie.fill(ordinaire)
    await saisie.press('Enter')
    await page.getByText('Proposition simulée.',{exact:true}).nth(2).waitFor()
    assert.equal(demandes[5].demande,ordinaire)
    assert.equal(demandes[5].apercu,false)
    assert.equal(demandes[5].contexteApercu,undefined)
    // Le menu d’images lit sa destination à l’ouverture de la télécommande.
    assert.deepEqual(autres.filter(n=>n!=='lire_destination_image'),[])
    assert.deepEqual(await appel('lire_surface',{surfaceId}),avant)
    console.log('Chat · aperçu à 390 px, refus et rechargement. Correction après un autre refus et relance à 960 px, puis envoi direct après effacement du brouillon.')
  }finally{await nav.close()}
},{A2UI_SIMULATION:'1',A2UI_VISION:'1'},true)
