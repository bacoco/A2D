import {chromium} from 'playwright-core'
import ipaddr from 'ipaddr.js'
import {lookup} from 'node:dns/promises'
import {request} from 'node:https'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtemp,readFile,rm,writeFile,readdir} from 'node:fs/promises'
import {lireImage,tailleMax} from '../chatbot/piece.mjs'

const executer=promisify(execFile)
const environnement=()=>({PATH:process.env.PATH,HOME:homedir(),LANG:'C.UTF-8'})
export async function avecChrome(f,{local=false}={}){
  const cache=join(homedir(),'.agent-browser/browsers')
  const noms=await readdir(cache).catch(()=>[])
  const executablePath=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/chromium',...noms.map(n=>join(cache,n,'chrome'))].find(p=>p&&existsSync(p))
  if(!executablePath)throw Error('Navigateur de mesure absent. Configurez CHROME_PATH.')
  const chrome=await chromium.launch({executablePath,chromiumSandbox:true,env:environnement(),args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'+(local?', EXCLUDE 127.0.0.1':'')]})
  const fin=setTimeout(()=>void chrome.close().catch(()=>{}),45000)
  try{return await f(chrome)}finally{clearTimeout(fin);await chrome.close()}
}

export function navigateur(f){
  return avecChrome(async chrome=>{
    const page=await chrome.newPage({viewport:{width:1440,height:960},javaScriptEnabled:false,serviceWorkers:'block'})
    page.setDefaultTimeout(15000)
    return f(page)
  })
}

export async function adressePublique(url,resoudre=lookup){
  const u=new URL(url)
  if(u.protocol!=='https:'||u.port||u.username||u.password||!u.hostname.includes('.')||u.hostname.includes(':'))
    throw Error('Indiquez une URL HTTPS publique, sans identifiants ni port personnalisé.')
  const adresses=await resoudre(u.hostname,{all:true,family:4})
  if(!adresses.length||adresses.some(({address})=>ipaddr.process(address).range()!=='unicast'))
    throw Error('Adresse non publique refusée.')
  return adresses[0].address
}

// Le navigateur ne contacte jamais la source. Seul ce lecteur HTTPS effectue les requêtes,
// sans cookies, avec adresse vérifiée et figée, certificat du domaine, sans redirection implicite.
async function telecharger(url,budget){
  if(--budget.requetes<0||budget.octets<=0)throw Error('Site trop lourd.')
  const ip=await adressePublique(url)
  return new Promise((ok,non)=>{
    const req=request(url,{family:4,agent:false,signal:budget.signal,lookup:(_,opts,cb)=>cb(null,ip,4),
      headers:{'Accept-Encoding':'identity','User-Agent':'Shape/1.0'}},res=>{
      const blocs=[]
      res.on('error',non)
      res.on('data',b=>{
        budget.octets-=b.length
        if(budget.octets<0)res.destroy(Error('Site trop lourd.'))
        else blocs.push(b)
      })
      res.on('end',()=>ok({status:res.statusCode,type:res.headers['content-type']??'',lieu:res.headers.location,body:Buffer.concat(blocs)}))
    })
    req.on('error',non)
    req.end()
  })
}

async function site(page,adresse){
  const budget={requetes:50,octets:12*1024*1024,signal:AbortSignal.timeout(18000)}
  let url=new URL(adresse),html
  for(let i=0;i<5;i++){
    const r=await telecharger(url,budget)
    if(r.status>=300&&r.status<400&&r.lieu){url=new URL(r.lieu,url);continue}
    if(r.status===200&&r.type.startsWith('text/html'))html=r.body
    break
  }
  if(!html)throw Error('La page HTML publique est inaccessible. Essayez une capture d’écran.')
  await page.route('**/*',async route=>{
    const req=route.request()
    try{
      if(req.isNavigationRequest()&&req.frame()===page.mainFrame()&&html){
        const body=html
        html=null
        return await route.fulfill({body,contentType:'text/html; charset=utf-8',headers:{
          'Content-Security-Policy':"default-src 'none'; style-src https: 'unsafe-inline'; img-src https: data:; font-src https: data:; base-uri 'none'; form-action 'none'; sandbox"}})
      }
      if(['stylesheet','image','font'].includes(req.resourceType())&&new URL(req.url()).origin===url.origin){
        const r=await telecharger(req.url(),budget)
        if(r.status===200&&/^(text\/css|image\/|font\/)/.test(r.type))return await route.fulfill({body:r.body,contentType:r.type})
      }
    }catch{}
    await route.abort().catch(()=>{})
  })
  await page.goto(url.href,{waitUntil:'load'})
  await page.evaluate(()=>document.fonts.ready.then(()=>true))
  const valeurs=await page.evaluate(()=>{
    const style=e=>getComputedStyle(e)
    const corps=document.querySelector('main p,article p,p')||document.body
    const action=document.querySelector('main button,button,a[class*="btn"],a')
    const bloc=document.querySelector('main,article')||document.body
    const titre=document.querySelector('h1,h2')||corps
    const a=action&&style(action)
    const fond=e=>e&&style(e).backgroundColor!=='rgba(0, 0, 0, 0)'?style(e).backgroundColor:e?.parentElement?fond(e.parentElement):null
    return {fond:fond(bloc),texte:style(corps).color,police:style(corps).fontFamily.slice(0,120),corps:style(corps).fontSize,
      titre:style(titre).fontSize,graisse:style(titre).fontWeight,interligne:style(corps).lineHeight,
      action:a&&(a.backgroundColor==='rgba(0, 0, 0, 0)'?a.color:a.backgroundColor),
      rayon:a?.borderRadius,ombre:a?.boxShadow.slice(0,120),bordure:a?.borderWidth,largeur:style(bloc).width,
      espacement:style(bloc).gap,marge:style(bloc).padding}
  })
  return {valeurs,url:'data:image/png;base64,'+(await page.screenshot()).toString('base64')}
}

export function fichierValide(url){
  if(typeof url!=='string')return false
  if(!url.startsWith('data:application/pdf;base64,'))return !!lireImage(url)
  const data=url.split(',')[1],pdf=Buffer.from(data,'base64')
  return pdf.length<=tailleMax&&pdf.toString('base64')===data&&pdf.subarray(0,5).toString()==='%PDF-'
}
async function pdf(url){
  const dir=await mkdtemp(join(tmpdir(),'shape-pdf-'))
  try{
    await writeFile(join(dir,'source.pdf'),Buffer.from(url.split(',')[1],'base64'),{mode:0o600})
    await executer('prlimit',['--as=805306368','--cpu=12','--fsize=12582912','--','pdftoppm','-png','-scale-to','1300','-l','4','source.pdf','page'],
      {cwd:dir,env:environnement(),timeout:16000,maxBuffer:64000})
    const fichiers=(await readdir(dir)).filter(n=>/^page-\d+\.png$/.test(n)).sort()
    if(!fichiers.length)throw Error()
    return await Promise.all(fichiers.map(async n=>'data:image/png;base64,'+await readFile(join(dir,n),'base64')))
  }catch{throw Error('Document illisible. Utilisez un PDF non protégé ou une capture.')}
  finally{await rm(dir,{recursive:true,force:true})}
}

// Extract Taste : mesurer les couleurs présentes dans les pixels, puis en faire attribuer les rôles par la vision.
async function pixels(page,url){
  return page.evaluate(async src=>{
    const image=new Image()
    image.src=src
    await image.decode()
    if(image.width*image.height>32000000)throw Error('Image trop grande.')
    const rapport=Math.min(1,1440/Math.max(image.width,image.height))
    const c=document.createElement('canvas')
    c.width=Math.max(1,Math.round(image.width*rapport));c.height=Math.max(1,Math.round(image.height*rapport))
    const ctx=c.getContext('2d')
    ctx.drawImage(image,0,0,c.width,c.height)
    const p=ctx.getImageData(0,0,c.width,c.height).data,compte=new Map()
    for(let i=0;i<p.length;i+=16){
      if(p[i+3]<160)continue
      const k=(p[i]<<16)+(p[i+1]<<8)+p[i+2]
      compte.set(k,(compte.get(k)||0)+1)
    }
    const couleurs=[...compte].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([v])=>'#'+v.toString(16).padStart(6,'0'))
    return {url:c.toDataURL(),couleurs,largeur:image.width,hauteur:image.height}
  },url)
}

export async function mesurer({adresse,fichiers,surfaceId},capturer){
  if([!!adresse,!!surfaceId,!!fichiers?.length].filter(Boolean).length!==1)throw Error('Choisissez une seule source.')
  let valeurs,originaux=fichiers,images=fichiers
  if(surfaceId)originaux=images=['data:image/png;base64,'+(await capturer({surfaceId})).data]
  if(fichiers){
    if(fichiers.length>4||!fichiers.every(fichierValide))throw Error('Format ou taille du fichier incompatible.')
    if(fichiers.some(s=>s.startsWith('data:application/pdf'))){
      if(fichiers.length!==1)throw Error('Sélectionnez un seul PDF.')
      images=await pdf(fichiers[0])
    }
  }
  if(adresse){
    const mesure=await navigateur(page=>site(page,adresse))
    valeurs=mesure.valeurs
    originaux=images=[mesure.url]
  }
  const sources=await navigateur(async page=>{
    const r=[]
    for(const url of images)r.push(await pixels(page,url))
    return r
  })
  return {valeurs,originaux,sources}
}
