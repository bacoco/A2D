// Lecture des deux guides exportés par Mimik, sans extension ni connexion réseau.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const dossier=resolve(process.env.SHAPE_PREUVES??'essais/mimik')
const navigateur=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true,args:['--disable-background-networking']})
try{
  for(const [nom,titre,etapes] of [
    ['parcours-1','Ink Club — inscription et confirmation',['Choose a session','Continue to sign-up','Confirm booking','Back to Ink Club']],
    ['parcours-2','Ink Club — retour sans confirmation',['Choose a session','Continue to sign-up','Full name','Change session','Back']]
  ]){
    const compte=etapes.length
    const contexte=await navigateur.newContext({offline:true,viewport:{width:1000,height:840}})
    try{
      const page=await contexte.newPage(),requetes=[]
      page.on('request',r=>{if(/^https?:\/\//.test(r.url()))requetes.push(r.url())})
      const chemin=join(dossier,nom+'.html')
      const octets=await readFile(chemin)
      await page.goto(pathToFileURL(chemin).href)
      const images=await page.locator('section[data-step] img').evaluateAll(async elements=>Promise.all(elements.map(async img=>{
        await img.decode();return {largeur:img.naturalWidth,hauteur:img.naturalHeight,local:img.src.startsWith('data:')}
      })))
      assert.equal(images.length,compte)
      assert.equal(images.filter(i=>i.local&&i.largeur>0&&i.hauteur>0).length,compte)
      const legendes=await page.locator('section[data-step]').allInnerTexts()
      assert.equal(legendes.length,compte)
      etapes.forEach((nom,i)=>assert.ok(legendes[i].includes(nom),`Étape ${i+1} : ${nom}`))
      const texte=await page.locator('body').innerText()
      assert.ok(texte.includes(titre))
      assert.doesNotMatch(texte,/Télécommande|TEMOIN-MIMIK/)
      assert.equal(requetes.length,0)
      console.log(nom,compte,'étapes · captures intégrées',JSON.stringify(images),'· requêtes HTTP(S)',requetes.length,'· SHA-256',createHash('sha256').update(octets).digest('hex'))
      console.log(texte)
      if(process.env.SHAPE_CAPTURES){
        await page.screenshot({path:join(dossier,nom+'-hors-ligne.png')})
        if(nom==='parcours-2')await page.locator('section[data-step]').nth(2).screenshot({path:join(dossier,'masquage-hors-ligne.png')})
      }
      if(process.env.SHAPE_CAPTURES)await writeFile(join(dossier,nom+'-texte.txt'),texte)
    }finally{await contexte.close()}
  }
}finally{await navigateur.close()}
