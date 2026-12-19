import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {join} from 'node:path'

const racine=process.argv[2]
assert(racine?.endsWith('/'),'Indiquer une URL de site terminée par /')
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true})
try{
 const p=await chrome.newPage({viewport:{width:1456,height:948},reducedMotion:'reduce'})
 const photo=nom=>process.env.SHAPE_MEDIA&&p.screenshot({path:join(process.env.SHAPE_MEDIA,nom+'.png')})
 p.setDefaultTimeout(15500)
 const erreurs=[]
 p.on('pageerror',e=>erreurs.push(e.message))
 for(const chemin of ['','videos/','canevas/']){
   const reponse=await p.goto(racine+chemin,{waitUntil:'load'})
   assert(reponse.ok())
   await p.evaluate(()=>document.fonts.ready)
   const n=await p.locator('article.tutorial').count()
   console.log(chemin||'accueil',n,await p.locator('#cinema-title').innerText())
   await photo(chemin?chemin.slice(0,-1):'accueil')
   assert.equal(n,chemin==='canevas/'?4:25)
   for(const [nom,compte] of [['libre',6],['canevas',8],['relier',9],['pilotage',8]]){
     const a=p.locator('article#'+nom)
     await a.locator('.start').click()
     await p.waitForFunction(n=>document.querySelector('#'+n+' video').currentTime>.4,nom)
     const [w,h,s,st]=await a.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.textTracks.length])
     assert.equal(w,1920);assert.equal(h,1080);assert.equal(st,1)
     assert.equal(Math.floor(s),nom==='libre'?32:nom==='relier'?50:nom==='pilotage'?47:38)
     await a.locator('.toggle').click()
     for(let i=1;i<=compte;i++){
       await a.locator('.slide').evaluate(async img=>await img.decode())
       assert.equal(await a.locator('.count').innerText(),i+' / '+compte)
       if(i<compte)await a.locator('[data-dir="1"]').click()
     }
     await a.locator('.enlarge-film').click()
     await p.locator('#cinema[open] [data-close]').click()
     console.log(nom,Math.round(s)+'s',compte+' étapes et agrandissement')
   }
 }
 await p.goto(racine+'#galerie',{waitUntil:'load'})
 const lien=p.locator('#galerie a[href="./canevas/"]')
 await lien.waitFor()
 await photo('galerie')
 await lien.click()
 await p.waitForURL(racine+'canevas/')
 assert.deepEqual(erreurs,[])
 console.log('Accès confirmé depuis la galerie')
}finally{await chrome.close()}
