import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {applyPatch} from 'diff'
import {inspecter} from '../../packages/application/cli.mjs'
import {navigateur,ouvrir,selection} from '../../packages/application/navigateur.mjs'

const html=readFileSync('essais/application/index.html','utf8')
const url='http://127.0.0.1:15501/'
const projet=mkdtempSync(join(tmpdir(),'shape-site-'))
const chemin=join(projet,'index.html')
const cible='[data-shape-id="choix"]'
const options={url,projet,fichier:'index.html',agent:true,maquette:'examples/ink-club.json',cible:'home/action_0',selecteur:cible}
const lire=()=>readFileSync(chemin,'utf8')
const ecrire=s=>writeFileSync(chemin,s)
let browser,csp,latence
const requetes=[]
const serveur=createServer((req,res)=>{
  requetes.push(req.method+' '+req.url)
  res.setHeader('content-type','text/html; charset=utf-8')
  if(csp)res.setHeader('content-security-policy',csp)
  res.end(latence?html:lire())
})

before(async()=>{
  serveur.listen(15501,'127.0.0.1')
  await once(serveur,'listening')
  browser=await navigateur(true)
})
after(async()=>{
  await browser?.close()
  serveur.close()
  rmSync(projet,{recursive:true,force:true})
})

// L’agent simulé ne reçoit que le dossier affiché au terminal.
function simulation({appliquer=false,annuler=false,conflit=false}={}){
  const messages=[]
  let dossier,apercu=false
  return {
    dire(message){
      messages.push(message)
      if(message.startsWith('Dossier d’échange'))dossier=message.split('\n')[1]
    },
    async question(question){
      if(question.startsWith('Créer'))return 'préparer'
      if(question.startsWith('Après')){
        const demande=JSON.parse(readFileSync(join(dossier,'demande.json')))
        assert.deepEqual(Object.keys(demande.element),['role','texte','styles'])
        assert.deepEqual(Object.keys(demande.element.styles),['couleur','fond','rayon'])
        assert.equal(demande.element.texte,'Choisir')
        assert.equal(demande.maquette.texte,'Choose a session')
        assert.ok(!JSON.stringify(demande).includes('Inscriptions'))
        writeFileSync(join(dossier,'reponse.json'),JSON.stringify({
          id:demande.id,texte:demande.maquette.texte,fond:'#102030',couleur:'#ffffff',rayon:17
        }))
        return 'lire'
      }
      if(question.startsWith('Avant')){
        const page=browser.contexts().at(-1).pages()[0]
        const images=await page.locator('img').evaluateAll(liste=>liste.map(img=>[img.naturalWidth,img.src]))
        assert.equal(images.length,2)
        assert.ok(images.every(([largeur])=>largeur>0))
        assert.notEqual(images[0][1],images[1][1])
        assert.equal(lire(),html)
        apercu=true
        if(conflit)ecrire(html+'<!-- sauvegarde extérieure -->')
        return appliquer?'appliquer':'non'
      }
      assert.match(question,/annuler/)
      assert.match(lire(),/border-radius: 17px;">Choose a session/)
      assert.ok(lire().includes('id="suite">Choisir'))
      const diff=messages.find(m=>m.includes('--- a/index.html\n+++ b/index.html\n'))
      assert.ok(diff)
      assert.equal(applyPatch(html,diff.slice(diff.indexOf('--- a/index.html'))),lire())
      return annuler?'annuler':''
    },
    verifier(){
      assert.ok(apercu)
      assert.ok(!existsSync(dossier))
      assert.deepEqual(readdirSync(projet),['index.html'])
      assert.ok(messages.some(m=>m.includes('libellé diffère')))
      const diff=messages.find(m=>m.includes('--- a/index.html\n+++ b/index.html\n'))
      assert.ok(diff,'Le terminal doit montrer les lignes réellement retirées et ajoutées au fichier.')
      assert.match(diff,/^-.*data-shape-id="choix"[^\n]*>Choisir<\/button>/m)
      assert.match(diff,/^\+.*data-shape-id="choix"[^\n]*border-radius: 17px;">Choose a session<\/button>/m)
    }
  }
}

test('Clic réel, style et position, zones privées et absence de script de la page',async()=>{
  ecrire(html+'<input value="privé"><p data-private>caché</p><script>document.title="exécuté"</script>')
  const vue=await ouvrir(browser,new URL(url))
  try{
    const promesse=selection(vue.page)
    await vue.page.locator(cible).click()
    const resultat=await promesse
    assert.equal(resultat.role,'button')
    assert.equal(resultat.texte,'Choisir')
    assert.ok(resultat.position.largeur>1)
    assert.equal(resultat.composant,'Inscriptions')
    assert.equal(resultat.styles.couleur,'rgb(23, 60, 46)')
    assert.ok(resultat.chemin.endsWith('button:nth-of-type(1)'))
    assert.equal(await vue.page.title(),'Atelier de gravure')
    for(const selecteur of ['input','[data-private]'])await assert.rejects(selection(vue.page,selecteur),/privée/)
    await assert.rejects(selection(vue.page,'button'),/exactement un/)
  }finally{await vue.fermer()}
})

test('URL seule en lecture, aucune association de fichier implicite',async()=>{
  ecrire(html)
  await inspecter(browser,{url,selecteur:cible},{dire:()=>{}})
  await assert.rejects(inspecter(browser,{url,agent:true},{}),/lecture seule/)
  await assert.rejects(inspecter(browser,{...options,selecteur:'button'},simulation()),/exactement un/)
  assert.equal(lire(),html)
})

test('Ligne de commande · incertitude sur deux boutons sans repère, et écriture interdite hors terminal',async()=>{
  const commande=(...args)=>promisify(execFile)(process.execPath,['packages/application/cli.mjs',url,'--selecteur','button:first-of-type',...args])
  const source=html.replace(' data-shape-id="choix"','')
  ecrire(source)
  const {stdout}=await commande()
  assert.match(stdout,/Source ambiguë/)
  await assert.rejects(commande('--agent','--projet',projet,'--fichier','index.html'),/Terminal interactif requis/)
  assert.equal(lire(),source)
})

test('Aperçu de la copie, refus, accord, rechargement et retour arrière',async()=>{
  for(const choix of [{},{appliquer:true,annuler:true},{appliquer:true}]){
    ecrire(html)
    const dialogue=simulation(choix)
    await inspecter(browser,options,dialogue)
    dialogue.verifier()
    if(choix.appliquer&&!choix.annuler)assert.match(lire(),/Choose a session/)
    else assert.equal(lire(),html)
  }
  assert.ok(requetes.every(r=>r==='GET /'))
})

test('Modification concurrente après aperçu conservée, proposition périmée',async()=>{
  ecrire(html)
  const dialogue=simulation({appliquer:true,conflit:true})
  await assert.rejects(inspecter(browser,options,dialogue),/source a changé/)
  dialogue.verifier()
  assert.match(lire(),/sauvegarde extérieure/)
})

test('Retour automatique si le serveur sert encore la version précédente',async()=>{
  ecrire(html)
  latence=true
  try{
    await assert.rejects(inspecter(browser,options,simulation({appliquer:true})),/restaurée/)
    assert.equal(lire(),html)
  }finally{latence=false}
})

test('Aperçu interdit avant écriture si CSP ou !important empêche le rendu voulu',async()=>{
  for(const verrou of ['csp','important']){
    const source=verrou==='csp'?html:html.replace('</style>','button{border-radius:0!important}</style>')
    ecrire(source)
    csp=verrou==='csp'?"style-src 'self'":undefined
    try{
      await assert.rejects(inspecter(browser,options,simulation({appliquer:true})),/Style non appliqué/)
      assert.equal(lire(),source)
    }finally{csp=undefined}
  }
})
