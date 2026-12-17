// Après npm run build. Deux Chromium isolés et un hébergement de recette en boucle locale.
import assert from 'node:assert/strict'
import {execFile,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,mkdtemp,readdir,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {promisify} from 'node:util'
import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import {pages as modele} from '../../examples/review.mjs'

const port=process.env.PORT_ESSAI??'16092'
const atelier='http://127.0.0.1:'+port
const dossier=await mkdtemp(join(tmpdir(),'shape-export-'))
const prefixe='/intranet/maquettes/'
const destination=join(dossier,'intranet','maquettes')
const statique=spawn('python3',['-u','-c',`
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from sys import argv
from urllib.parse import urlsplit
class Fichiers(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def translate_path(self, path):
        chemin = urlsplit(path).path
        return super().translate_path(chemin.removeprefix(argv[2]) if chemin.startswith(argv[2]) else '/.absent')
serveur = ThreadingHTTPServer(('127.0.0.1', 0), partial(Fichiers, directory=argv[1]))
print(serveur.server_port)
serveur.serve_forever()
`,destination,prefixe],{cwd:dossier,stdio:['ignore','pipe','inherit']})
const fermeStatique=once(statique,'exit')
const portStatique=Number((await Promise.race([once(statique.stdout,'data'),fermeStatique]))[0])
assert.ok(portStatique>0,'Le serveur statique doit annoncer son port.')
const heberge='http://maquettes.shape.test:'+portStatique
const source=process.env.SHAPE_EXPORT_AVANT
const serveur=spawn(process.execPath,['serveur.mjs'],{
  cwd:source||process.cwd(),
  env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_SIMULATION:'1',
    A2UI_EXPORT_DIR:destination,A2UI_EXPORT_URL:heberge+prefixe},
  stdio:['ignore','pipe','inherit']
})
const ferme=once(serveur,'exit')
const cdp=process.env.SHAPE_EXPORT_CDP
const chrome=()=>chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',chromiumSandbox:true,
  args:['--no-proxy-server','--host-resolver-rules=MAP maquettes.shape.test 127.0.0.1',
    ...(cdp&&!navigateur?['--remote-debugging-port='+cdp]:[])]})
let navigateur,autre

async function outil(name,arguments_={}){
  const rep=await fetch(atelier+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:arguments_})})
  const r=await rep.json()
  assert.equal(!!r.isError,false,r.content?.[0]?.text)
  return JSON.parse(r.content[0].text)
}
async function capturer(page,nom){
  if(!cdp||!process.env.SHAPE_EXPORT_PREUVES)return
  await page.bringToFront()
  await promisify(execFile)(process.execPath,['node_modules/agent-browser/bin/agent-browser.js',
    '--session','shape-export-'+cdp,'--cdp',cdp,'screenshot',...(nom==='lecteur'?['--full']:[]),
    join(process.env.SHAPE_EXPORT_PREUVES,nom+'.png')])
}

try{
  assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),atelier)
  const image=join(dossier,'image.png')
  await writeFile(image,PNG.sync.write({width:2,height:2,data:Buffer.from([25,100,80,255,255,240,160,255,255,240,160,255,25,100,80,255])}))
  const {source:photo}=await outil('ajouter_image',{chemin:image})
  const pages=structuredClone(modele)
  pages[0].donnees={demo:{nom:'Exemple'},brouillon:'DONNEE_PRIVEE_DE_RECETTE'}
  pages[0].composants.find(c=>c.id==='left').enfants.push('nom','note','photo','illustration','fragment','lien_direct','hors')
  pages[0].composants.push(
    {id:'nom',component:'ChampSaisie',libelle:'Nom du participant',valeur:{'@path':'/demo/nom'}},
    {id:'note',component:'ChampSaisie',libelle:'Note libre'},
    {id:'photo',component:'ContenuMedias',source:photo,alternative:'Image locale de recette'},
    {id:'illustration',component:'ContenuMedias',source:'/illustration.svg',alternative:'Illustration intégrée'},
    {id:'fragment',component:'Libre',html:'<p data-recette="interne">Contenu mis en forme</p>'},
    {id:'lien_direct',component:'Lien',libelle:'Aller à la deuxième page',lien:'/review_check'},
    {id:'hors',component:'Lien',libelle:'Ouvrir la ressource externe',lien:heberge+prefixe+'hors.html'}
  )
  const colonne=pages[1].composants.find(c=>c.id==='left')
  colonne.enfants[colonne.enfants.indexOf('next')]='groupe'
  pages[1].composants.push({id:'groupe',component:'GroupeBoutons',enfants:['next']})
  pages[2].composants.find(c=>c.id==='left').enfants.push('retour')
  pages[2].composants.push({id:'retour',component:'Bouton',libelle:'Revenir',action:{event:{name:'retour'}}})
  const liens=pages.map((p,i)=>({source:p.id,element:'next',destination:pages[(i+1)%pages.length].id}))
  liens.push({source:'review_finish',element:'retour',destination:'@retour'})
  await outil('valider_plan',{pages,liens,revision:0,prd:'PRD_PRIVE_DE_RECETTE'})
  await outil('piloter_page',{active:'review_start',mode:'Utiliser'})
  await outil('modifier_theme',{surfaceId:'review_start',id:'next',light:{radius:'17px'}})

  navigateur=await chrome()
  const contexte=await navigateur.newContext({locale:'fr-FR',viewport:{width:1040,height:840},permissions:['clipboard-read','clipboard-write']})
  const maquette=await contexte.newPage()
  const titreInitial='Run a design review'
  await maquette.goto(atelier+'/?editeur&duo&surface=review_start')
  await maquette.getByRole('button',{name:/^Continuer/}).click()
  await maquette.getByRole('heading',{name:titreInitial}).waitFor()
  const rayon=p=>p.getByRole('button',{name:'Start review'}).evaluate(el=>getComputedStyle(el).borderRadius)
  await maquette.waitForFunction(()=>getComputedStyle(document.querySelector('[data-noeud="next"] button')).borderRadius==='17px')
  const rayonInitial=await rayon(maquette)
  const pupitre=await contexte.newPage()
  await pupitre.goto(atelier+'/?voix&duo&surface=review_start')
  await pupitre.getByRole('button',{name:'Pages',exact:true}).click()
  await pupitre.getByRole('button',{name:'Brief',exact:true}).waitFor()
  const exporter=pupitre.getByRole('button',{name:'Exporter la maquette interactive'})
  if(source){
    assert.equal(await exporter.count(),0)
    await capturer(pupitre,'avant')
    console.log('Avant · maquette accessible via Utiliser, action de publication absente de la télécommande.')
  }else{
    // Une saisie de démonstration dans le navigateur de l'auteur reste locale.
    await maquette.getByLabel('Nom du participant').fill('Saisie locale de l’auteur')
    // Une destination absente échoue proprement et le même projet peut être republié.
    await exporter.click()
    await pupitre.getByText('Le dossier d’hébergement est inaccessible.',{exact:true}).waitFor()
    await mkdir(destination,{recursive:true})
    const {espace,revision}=await outil('lire_projet')
    const corps=JSON.stringify({espace,revision})
    const exporterVia=(origin,type)=>fetch(atelier+'/exporter',{method:'POST',headers:{origin,'Content-Type':type},body:corps})
    assert.equal((await exporterVia(heberge,'application/json')).status,403)
    assert.equal((await exporterVia(atelier,'text/plain')).status,415)
    assert.deepEqual(await readdir(destination),[])
    await writeFile(join(destination,'hors.html'),'<title>Destination externe</title>')
    await exporter.click()
    const lien=pupitre.getByRole('link',{name:'Ouvrir le lien'})
    await lien.waitFor()
    const premier=await lien.getAttribute('href')
    assert.ok(premier?.startsWith(heberge+prefixe))
    await pupitre.getByRole('button',{name:'Copier le lien'}).click()
    assert.equal(await pupitre.evaluate(()=>navigator.clipboard.readText()),premier)
    await capturer(pupitre,'apres')
    const pageA=contexte.waitForEvent('page')
    await lien.click()
    const lecteur=await pageA
    await lecteur.getByRole('heading',{name:titreInitial}).waitFor()
    assert.equal(await rayon(lecteur),rayonInitial)
    await outil('retoucher',{surfaceId:'review_start',id:'title',proprietes:{texte:'Révision suivante'}})
    await maquette.getByRole('heading',{name:'Révision suivante'}).waitFor()
    await maquette.getByRole('button',{name:'Start review'}).click()
    await maquette.getByRole('heading',{name:'Follow the first click'}).waitFor()
    assert.equal((await outil('lire_projet')).active,'review_check')
    await outil('appliquer_gabarit',{gabarit:'encre'})
    await outil('modifier_theme',{aspect:'dark'})
    const réponse=pupitre.waitForResponse(r=>r.url()===atelier+'/exporter'&&r.request().method()==='POST')
    await exporter.click()
    const {url:second}=await (await réponse).json()
    assert.notEqual(premier,second)
    await pupitre.close()
    await maquette.close()
    serveur.kill()
    await ferme
    await assert.rejects(fetch(atelier+'/atelier'))

    autre=await chrome()
    const mobile=await autre.newPage({locale:'fr-FR',viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    const requetes=[]
    for(const page of [lecteur,mobile])page.on('request',r=>requetes.push(r.url()))
    await lecteur.reload()
    await mobile.goto(premier)
    await mobile.getByRole('heading',{name:titreInitial}).waitFor()
    assert.equal(await mobile.locator('img[alt="Image locale de recette"]').evaluate(async img=>{await img.decode();return img.naturalWidth}),2)
    assert.ok(await mobile.locator('img[alt="Illustration intégrée"]').evaluate(async img=>{await img.decode();return img.naturalWidth})>0)
    assert.equal(await mobile.getByText('Contenu mis en forme',{exact:true}).getAttribute('data-recette'),null)
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    assert.equal(await rayon(mobile),rayonInitial)
    assert.equal(await mobile.getByLabel('Nom du participant').inputValue(),'Exemple')
    await lecteur.getByLabel('Nom du participant').fill('Visiteur A')
    await lecteur.getByLabel('Note libre').fill('Note A')
    await mobile.getByLabel('Nom du participant').fill('Visiteur B')
    assert.equal(await mobile.getByLabel('Note libre').inputValue(),'')
    const externe=contexte.waitForEvent('page')
    await lecteur.getByRole('link',{name:'Ouvrir la ressource externe'}).click()
    const fenetre=await externe
    await fenetre.waitForURL(heberge+prefixe+'hors.html')
    await fenetre.close()
    await lecteur.getByRole('link',{name:'Aller à la deuxième page'}).press('Enter')
    await lecteur.getByRole('heading',{name:'Follow the first click'}).waitFor()
    await lecteur.waitForFunction(()=>document.activeElement?.textContent==='Follow the first click')
    assert.equal(await mobile.getByRole('heading',{name:titreInitial}).count(),1)
    await lecteur.getByRole('button',{name:'Finish review'}).press('Enter')
    await lecteur.getByRole('heading',{name:'Choose one change'}).waitFor()
    await lecteur.getByRole('button',{name:'Revenir'}).click()
    await lecteur.getByRole('heading',{name:'Follow the first click'}).waitFor()
    await lecteur.goBack()
    await lecteur.getByRole('heading',{name:titreInitial}).waitFor()
    assert.equal(await lecteur.getByLabel('Nom du participant').inputValue(),'Visiteur A')
    assert.equal(await lecteur.getByLabel('Note libre').inputValue(),'Note A')
    assert.equal(await mobile.getByLabel('Nom du participant').inputValue(),'Visiteur B')
    await capturer(lecteur,'lecteur')
    const json=await (await fetch(second.replace(heberge,'http://127.0.0.1:'+portStatique)+'maquette.json')).text()
    assert.doesNotMatch(json,/DONNEE_PRIVEE_DE_RECETTE|PRD_PRIVE_DE_RECETTE/)
    assert.deepEqual(JSON.parse(json).pages.map(p=>p.surface.surfaceId),pages.map(p=>p.id))
    await mobile.goto(second)
    await mobile.getByRole('heading',{name:'Révision suivante'}).waitFor()
    await mobile.waitForFunction(()=>document.documentElement.dataset.gabarit==='encre'&&document.documentElement.dataset.frTheme==='dark')
    assert.ok(requetes.length>0&&requetes.every(adresse=>new URL(adresse).origin===heberge))
    console.log('Après · export et copie du lien, échec puis relance, deux versions servies par Python, atelier arrêté.')
    console.log('Chromium · trois pages, clavier, retour et lien externe, images, thème et gabarit, saisies isolées, largeur 390 px, aucune requête à Shape.')
    console.log('Publication refusée avec une origine étrangère ou un corps text/plain. Les saisies d’atelier, le brief et les données non liées restent privés.')
  }
}finally{
  await autre?.close()
  await navigateur?.close()
  if(serveur.exitCode===null&&serveur.signalCode===null)serveur.kill()
  await ferme
  statique.kill()
  await fermeStatique
  await rm(dossier,{recursive:true,force:true})
}
