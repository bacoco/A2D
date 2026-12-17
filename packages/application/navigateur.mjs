import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {environnement} from '../../navigateur.mjs'

export function adresseLocale(url){
  const u=new URL(url)
  if(u.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(u.hostname)
    ||u.username||u.password||u.search||u.hash)
    throw Error('Indiquer une URL HTTP locale sans identifiant, paramètres ou fragment.')
  return u
}

export function navigateur(headless){
  const executablePath=process.env.CHROME_PATH||[chromium.executablePath(),'/usr/bin/google-chrome','/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
  return chromium.launch({executablePath,headless,env:environnement(),chromiumSandbox:process.platform==='linux'&&process.getuid()!==0})
}

// Les aperçus remplacent seulement la réponse HTML de cette navigation.
// Le serveur du projet ne reçoit ni la proposition ni une requête d’écriture.
export async function ouvrir(browser,url,copie){
  const contexte=await browser.newContext({serviceWorkers:'block',acceptDownloads:false})
  const page=await contexte.newPage()
  const politique="default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; base-uri 'none'; form-action 'none'; frame-src 'none'"
  let autorisee=false,csp=''
  await contexte.route('**/*',async route=>{
    const r=route.request()
    const adresse=new URL(r.url())
    const document=r.resourceType()==='document'
    if(r.method()!=='GET'||adresse.origin!==url.origin||adresse.username||adresse.password
      ||(document?(!autorisee||adresse.href!==url.href||r.frame()!==page.mainFrame()):!['stylesheet','font','image'].includes(r.resourceType())))
      return route.abort()
    if(document)autorisee=false
    try{
      if(document&&copie!==undefined)return await route.fulfill({body:copie.html,contentType:'text/html; charset=utf-8',headers:{'content-security-policy':copie.csp||politique}})
      const reponse=await route.fetch({maxRedirects:0,timeout:10000})
      if(!reponse.ok())return await route.abort()
      if(!document)return await route.fulfill({response:reponse})
      const type=reponse.headers()['content-type']||''
      if(!/^text\/html\b/i.test(type))return await route.abort()
      // Conserver aussi les éventuelles restrictions du projet.
      csp=[reponse.headers()['content-security-policy'],politique].filter(Boolean).join(', ')
      await route.fulfill({body:await reponse.body(),contentType:type,headers:{'content-security-policy':csp}})
    }catch{await route.abort().catch(()=>{})}
  })
  async function charger(){
    autorisee=true
    const r=await page.goto(url.href,{waitUntil:'load',timeout:15000})
    if(!r?.ok()||page.url()!==url.href)throw Error('Échec du chargement de la page locale.')
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    return (await r.body()).toString('utf8')
  }
  try{
    const html=await charger()
    return {page,html,csp,charger,fermer:()=>contexte.close()}
  }catch(e){await contexte.close();throw e}
}

// Cette fonction s’exécute dans l’onglet sans exposer de pont vers Node.
function relever(selecteur){
  function decrire(cible){
    const secret='input, textarea, select, [contenteditable], [data-private], [data-prive], [autocomplete]'
    const e=cible.closest('button,a,h1,h2,h3,h4,h5,h6,label,[data-shape-id]')||cible
    if(e.closest(secret)||e.querySelector(secret)||cible.closest(secret))return null
    const balise=e.localName
    const implicite={button:'button',a:e.hasAttribute('href')?'link':'generic',p:'paragraph'}[balise]||(/^h[1-6]$/.test(balise)?'heading':'generic')
    const chemin=[]
    for(let n=e;n;n=n.parentElement){
      let index=1
      for(let f=n.previousElementSibling;f;f=f.previousElementSibling)if(n.localName===f.localName)index++
      chemin.unshift(n.localName+':nth-of-type('+index+')')
    }
    const rect=e.getBoundingClientRect()
    const style=getComputedStyle(e)
    const repere=e.getAttribute('data-shape-id')
    return {
      chemin:chemin.join(' > '),balise,role:e.getAttribute('role')||implicite,
      texte:(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,161),
      position:{x:rect.x,y:rect.y,largeur:rect.width,hauteur:rect.height},
      styles:{couleur:style.color,fond:style.backgroundColor,rayon:style.borderRadius},
      repere,composant:e.closest('[data-component]')?.getAttribute('data-component')||null,
      sourceIndiquee:e.closest('[data-shape-source]')?.getAttribute('data-shape-source')||null
    }
  }
  if(selecteur){
    const cibles=document.querySelectorAll(selecteur)
    if(cibles.length!==1)throw Error('Le sélecteur doit désigner exactement un élément.')
    return decrire(cibles[0])
  }
  return new Promise(resolve=>{
    document.addEventListener('click',event=>{
      event.preventDefault()
      event.stopImmediatePropagation()
      resolve(decrire(event.target))
    },{capture:true,once:true})
    document.addEventListener('keydown',event=>{if(event.key==='Escape')resolve(null)})
  })
}

export async function selection(page,selecteur){
  const element=await page.evaluate(relever,selecteur)
  if(!element)throw Error('Sélection annulée ou zone privée.')
  if(!/^[a-z][\w-]*$/.test(element.balise)||!/^[a-z-]{1,32}$/.test(element.role)
    ||element.texte.length>160||element.position.largeur<=0||element.position.hauteur<=0)
    throw Error('Choisir un élément visible, au rôle et au texte courts.')
  return element
}

const cibler=element=>'[data-shape-id="'+element.repere+'"]'
export async function verifierRendu(page,element,proposition={}){
  const actuel=await selection(page,cibler(element))
  if(actuel.texte!==(proposition.texte??element.texte)||actuel.role!==element.role||actuel.balise!==element.balise)
    throw Error('Le texte ou le rôle rendu ne correspond pas à la proposition.')
  for(const cle of ['couleur','fond','rayon']){
    let attendu=element.styles[cle]
    if(proposition[cle]!==undefined){
      attendu=cle==='rayon'?proposition.rayon+'px':
        'rgb('+proposition[cle].slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')'
    }
    if(actuel.styles[cle]!==attendu)throw Error('Style non appliqué ou différent du rendu attendu ('+cle+').')
  }
  if(proposition.id&&actuel.texte===element.texte&&Object.keys(actuel.styles).every(cle=>actuel.styles[cle]===element.styles[cle]))
    throw Error('Aucun effet sur le texte ni sur les styles calculés.')
  return actuel
}

export async function apercu(browser,url,original,copie,element,proposition){
  const images=[]
  for(const [html,changement] of [[original.html,{}],[copie,proposition]]){
    const vue=await ouvrir(browser,url,{html,csp:original.csp})
    try{
      const rendu=await verifierRendu(vue.page,element,changement)
      if(rendu.position.largeur>1280||rendu.position.hauteur>720)throw Error('Choisir une zone plus petite.')
      const png=await vue.page.locator(cibler(element)).screenshot({animations:'disabled',timeout:5000})
      images.push(png.toString('base64'))
    }finally{await vue.fermer()}
  }
  const comparaison=await browser.newPage({javaScriptEnabled:false})
  await comparaison.setContent('<title>Shape · Comparaison locale</title><style>body{font:18px system-ui;margin:4vw;color:#18201f}main{display:flex;gap:3vw;flex-wrap:wrap}figure{margin:0}figcaption{margin-bottom:20px}img{border:1px solid #ccc;max-width:90vw}</style><h1>Retouche de l’application</h1><main>'+
    images.map((image,index)=>'<figure><figcaption>'+(index?'Proposition':'Version actuelle')+'</figcaption><img src="data:image/png;base64,'+image+'"></figure>').join('')+
    '</main><p>Vérifiez le détail du changement et décidez dans le terminal.</p>')
  await comparaison.bringToFront()
  return comparaison
}
