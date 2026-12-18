import {chromium} from 'playwright-core'
import {avecServeur} from './client-mcp.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}
import assert from 'node:assert/strict'
import {join} from 'node:path'

const capture=process.env.SHAPE_IMAGES==='1'
const dossier=process.env.SHAPE_MEDIA
const base=process.env.A2UI_BASE_PATH??'/'
const navigateur=await chromium.launch({
  executablePath:process.env.CHROME_PATH??chromium.executablePath(),
  headless:!capture,
  args:capture?['--auto-accept-this-tab-capture','--auto-select-tab-capture-source-by-title=Shape · Maquette et télécommande','--use-fake-ui-for-media-stream']:[]
})
try{
  await avecServeur(async({appel,url})=>{
    await appel('valider_plan',plan)
    await appel('piloter_page',{active:'home',mode:'Utiliser'})
    const p=await navigateur.newPage({viewport:{width:1440,height:940}})
    p.setDefaultTimeout(9500)
    const photo=async nom=>{if(dossier)await p.screenshot({path:join(dossier,nom+'.png')})}
    const accueil=async()=>{
      await p.goto(url)
      const cadre=p.frameLocator('iframe[title="Maquette"]')
      await cadre.locator('.bienvenue').waitFor()
      await cadre.locator('body').evaluate(async el=>{await el.ownerDocument.fonts.ready})
      const trames=p.frames().filter(f=>f.url().includes('duo'))
      const donnees=(await Promise.all(trames.map(f=>f.evaluate(()=>performance.getEntriesByType('resource')
        .filter(e=>/\/assets\/index-.*\.(js|css)$/.test(e.name)).map(e=>[e.transferSize,e.encodedBodySize,e.decodedBodySize]))))).flat()
      console.log('JS et CSS principaux, octets transférés, encodés, décodés',JSON.stringify(donnees))
      assert.equal(donnees.length,4)
      assert(donnees.reduce((s,[v])=>s+v,0)<donnees.reduce((s,[,,v])=>s+v,0)/3)
      return cadre
    }
    const a=await accueil()
    await p.waitForTimeout(500)
    if(!capture)await photo('accueil')
    if(capture){
      await a.getByRole('button',{name:/^Continuer/}).click()
      await a.getByText('Enregistrer un parcours',{exact:true}).click()
      await a.getByRole('button',{name:'Avec captures de l’onglet'}).click()
      await a.getByText(/Enregistrement · 0 étapes/).waitFor({timeout:20000}).catch(async e=>{await photo('echec');throw e})
      await photo('prise')
      const msg=await a.locator('.parcours-commandes').innerText()
      console.log(msg)
      assert(!msg.includes('restent enregistrées')&&!msg.includes('setCaptureHandleConfig'))
      await a.getByRole('button',{name:'Choose a session'}).click()
      await a.getByRole('button',{name:'Continue to sign-up'}).waitFor()
      await a.getByRole('button',{name:'Terminer',exact:true}).click()
      await a.locator('.parcours-commandes img').waitFor()
      const dimensions=await a.locator('.parcours-commandes img').evaluate(i=>[i.naturalWidth,i.naturalHeight])
      console.log('Image de la maquette',dimensions)
      assert(Math.abs(dimensions[0]/dimensions[1]-await a.locator('body').evaluate(()=>innerWidth/innerHeight))<0.03)
      await photo('guide')
      return
    }
    // Avec la télécommande par-dessus la maquette, ne pas demander de partage.
    const repli=await navigateur.newPage()
    await repli.addInitScript(()=>{
      navigator.mediaDevices.getDisplayMedia=async()=>{throw Error('Partage inattendu.')}
    })
    await repli.goto(url)
    await repli.locator('#detacher').click()
    await repli.locator('#reduire').click()
    const simple=repli.frameLocator('iframe[title="Maquette"]')
    await simple.getByRole('button',{name:/^Continuer/}).click()
    await simple.getByText('Enregistrer un parcours',{exact:true}).click()
    await simple.getByRole('button',{name:'Avec captures de l’onglet'}).click()
    await simple.getByText(/Deux fenêtres.*étapes restent enregistrées/).waitFor()
    await repli.close()
    console.log('Télécommande flottante, conseil de passer en deux fenêtres et étapes conservées.')
    const fichiers=await a.locator('script[type=module],link[rel=stylesheet]').evaluateAll(els=>
      els.map(e=>e.src||e.href).filter(f=>/\/assets\/index-.*\.(js|css)$/.test(f)))
    assert.equal(fichiers.length,2)
    for(const fichier of fichiers){
      const charger=async(encodage,attendu)=>{
        const r=await fetch(fichier,{headers:{'Accept-Encoding':encodage}})
        assert.equal(r.status,200)
        assert.equal(r.headers.get('content-encoding'),attendu)
        assert.equal(r.headers.get('vary'),'Accept-Encoding')
        assert.match(r.headers.get('cache-control'),/private.*immutable/)
        return Buffer.from(await r.arrayBuffer())
      }
      const original=await charger('identity',null)
      assert(original.equals(await charger('gzip, br','br')))
      assert(original.equals(await charger('br;q=0, gzip','gzip')))
      assert(original.equals(await charger('br;q=0, gzip;q=0',null)))
    }
    console.log('JS et CSS identiques en clair, en Brotli et en gzip après décompression.')
    assert.equal((await fetch(url+'?editeur')).headers.get('cache-control'),'no-store')
    assert.equal((await fetch(url+'atelier')).headers.get('content-encoding'),null)
    for(const width of [1024,1280,1920,1440]){
      await p.setViewportSize({width,height:width===1440?940:820})
      assert(await a.locator('.bienvenue').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    }
    assert.equal(await a.getByRole('heading',{name:'Du croquis à la maquette.'}).count(),1)
    const galerie=a.getByRole('button',{name:/Voir mes 4 pages/})
    await galerie.click()
    const pages=a.locator('.grille-canevas article')
    await pages.nth(3).waitFor()
    assert.equal(await pages.count(),4)
    for(const page of await pages.all()){
      await page.frameLocator('iframe').locator('[data-surface] main').first().waitFor()
    }
    await photo('galerie')
    await pages.nth(1).getByRole('button',{name:/Modifier/}).click()
    await a.locator('.bienvenue').waitFor({state:'hidden'})
    const projet=await appel('lire_projet')
    assert.equal(projet.active,plan.pages[1].id)
    assert.equal(projet.mode,'Montrer')
    await p.frameLocator('iframe[title="Télécommande"]').locator('[aria-label="Édition"][aria-pressed=true]').waitFor()
    await a.getByText('Pick your session',{exact:true}).first().waitFor()
    await photo('edition')
    const b=p.frameLocator('iframe[title="Télécommande"]')
    await b.getByRole('button',{name:'Pages',exact:true}).click()
    await b.getByRole('button',{name:'Voir les pages en miniature'}).click()
    await pages.nth(3).waitFor()
    await a.getByRole('button',{name:'Grands aperçus'}).click()
    await a.locator('.grille-canevas[data-grand=true]').waitFor()
    await pages.first().getByRole('button',{name:/Afficher/}).click()
    await a.locator('.bienvenue').waitFor({state:'hidden'})
    const retour=await appel('lire_projet')
    assert.equal(retour.active,'home')
    assert.equal(retour.mode,'Utiliser')
    await b.getByRole('button',{name:'Accueil de Shape'}).click()
    await a.getByRole('button',{name:'Nouveau projet',exact:false}).first().click()
    await a.getByRole('button',{name:'Annuler',exact:true}).click()
    assert.equal((await appel('lire_projet')).pages.length,4)
    await a.getByRole('button',{name:/Créer avec le chat/}).click()
    await b.locator('.conversation textarea').waitFor()
    await b.getByRole('button',{name:'Pages',exact:true}).click()
    await b.getByRole('button',{name:'Accueil de Shape'}).click()
    await a.getByRole('button',{name:/Dessiner une page/}).click()
    await a.locator('.bienvenue').waitFor({state:'hidden'})
    const dessin=await appel('lire_projet')
    assert.equal(dessin.pages.length,5)
    assert.equal(dessin.mode,'Annoter')
    assert.match(dessin.active,/^esquisse_/)
    console.log('Quatre vignettes rendues, deuxième page ouverte en édition, première en lecture.')
    console.log('Nouveau projet annulé, chat ouvert, cinquième page créée pour le dessin.')
  },{env:{A2UI_BASE_PATH:base,A2UI_PUBLIC_ORIGIN:'https://exemple.invalid'}})
}finally{await navigateur.close()}
