import {miniatures} from './miniatures.mjs'
import {statique} from './statique.mjs'
import {connecterEnregistrement} from './enregistrement.mjs'
import {lireImage,tailleMax,maxReferences,referencesValides} from '../chatbot/piece.mjs'
import {connecter} from './telecommande.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {cheminImage} from './images.mjs'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js'
import {serveurMcp} from './outils.mjs'
import {borner} from '../coeur/index.mjs'

export async function clientLocal(options){
  const [a,b]=InMemoryTransport.createLinkedPair()
  const client=new Client({name:'atelier',version:'0.0.0'},{capabilities:{extensions:{'org.a2ui/ui':{}}}})
  await serveurMcp(options,true).connect(a)
  await client.connect(b)
  return client
}
const lectures=new Set(['lire_projet','lire_contexte','versions','lire_surface','lire_proposition','decrire_composant','lire_commentaires_partages','lire_destination_image'])
const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'}
export function http(options,client,llm){
  const miniature=miniatures()
  const conversation=llm?.conversation
  const {coeur,base='/',originePublique}=options
  const serveur=createServer(async(req,res)=>{
    const origine='http://127.0.0.1:'+req.socket.localPort
    if(req.headers.host!==origine.slice(7)||(req.headers.origin&&req.headers.origin!==origine&&req.headers.origin!==originePublique))
      return res.writeHead(403).end()
    const url=new URL(req.url,origine)
    // La sonde locale sans navigateur reste disponible lors d’un changement de préfixe.
    const sonde=req.method==='POST'&&url.pathname==='/outil'&&!req.headers.origin&&!req.headers['x-forwarded-for']
    if(!sonde&&!url.pathname.startsWith(base))return res.writeHead(404).end()
    const pathname=sonde?url.pathname:url.pathname.slice(base.length-1)
    try{
      if(req.method==='GET'&&pathname==='/planche.png'&&options.images){
        const image=await options.images('planche')
        return res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-cache'}).end(Buffer.from(image,'base64'))
      }
      if(req.method==='GET'&&pathname==='/atelier')
        return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({atelier:'a2dsfr.duo',profil:options.profil,conversation:!!conversation,albert:!!llm?.etat.albert,modele:llm?.etat.modele,fichiers:true,multiImages:true,vision:llm?.etat.vision}))
      if(req.method==='GET'&&pathname==='/exporter'&&options.exportation)
        return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(options.exportation.etat()))
      if(req.method==='GET'&&pathname==='/enregistrement')return connecterEnregistrement(options,res)
      if(req.method==='GET'&&pathname==='/telecommande')return connecter(options,res,url)
      if(req.method==='GET'&&pathname==='/theme'&&options.abonnesTheme){
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
        const id=url.searchParams.get('essai')
        const essai=options.rendus?.theme(id)??llm?.themeEssai?.(id)
        const envoyer=()=>res.write('data: '+JSON.stringify(essai??options.theme)+'\n\n')
        options.abonnesTheme.add(envoyer)
        res.on('close',()=>options.abonnesTheme.delete(envoyer))
        envoyer()
        return
      }
      if(req.method==='GET'&&pathname==='/flux'){
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
        const envoyer=messages=>res.write('data: '+JSON.stringify(messages)+'\n\n')
        envoyer(coeur.instantane())
        const oublier=coeur.ecouter(envoyer)
        res.on('close',oublier)
        return
      }
      const image=req.method==='GET'&&options.dossierImages&&cheminImage.exec(pathname)?.[1]
      if(image){
        const lire=()=>readFile(join(options.dossierImages,image)).catch(()=>undefined)
        const reduite=image.endsWith('.png')&&url.searchParams.has('miniature')?await miniature(image,lire):undefined
        const donnees=reduite??await lire()
        if(!donnees)return res.writeHead(404).end()
        return res.writeHead(200,{'Content-Type':types[image.split('.').pop()],'Cache-Control':'public, max-age=31536000, immutable'}).end(donnees)
      }
      // Garder les vues explicites, la capture et le lancement local indépendants.
      if(req.method==='GET'&&pathname==='/'&&originePublique&&conversation&&(!url.search||url.search==='?canevas')){
        const duo=await readFile(new URL('../editeur/duo.html',import.meta.url))
        return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(duo)
      }
      // Une variante agrandie a sa propre adresse, distincte de l’atelier.
      const apercuVariante=pathname==='/apercu-variante'||pathname==='/apercu-variante/'
      if(req.method==='GET'&&apercuVariante&&(!url.searchParams.get('capture')||!url.searchParams.get('essai')))
        return res.writeHead(400,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}).end('Aperçu indisponible. Revenez à la comparaison puis agrandissez la proposition.')
      if(req.method==='GET'&&(pathname==='/'||apercuVariante||pathname==='/illustration.svg'||/^\/assets\/[\w.-]+$/.test(pathname))){
        const f=pathname==='/'||apercuVariante?'index.html':pathname.slice(1)
        let {donnees,entetes}=await statique(f,req.headers['accept-encoding'])
        if(f==='index.html'&&!conversation)donnees=donnees.toString().replace('<html','<html data-autonome')
        return res.writeHead(200,{'Content-Type':types[f.split('.').pop()]??'application/octet-stream',...entetes}).end(donnees)
      }
      if(req.method!=='POST')return res.writeHead(404).end()
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return res.writeHead(415).end()
      const chat=pathname==='/conversation'&&conversation
      const avecImages=chat||llm&&(pathname==='/llm'||pathname==='/mcp')
      const limite=262144+(avecImages?maxReferences*(4*Math.ceil(tailleMax/3)+128):0)
      const blocs=[]
      let taille=0
      for await(const b of req){
        if((taille+=b.length)>limite)return res.writeHead(413).end()
        blocs.push(b)
      }
      const corps=JSON.parse(Buffer.concat(blocs).toString())
      // Seules les pièces jointes valides peuvent dépasser les 256 Kio des arguments.
      const appel=llm&&pathname==='/mcp'&&corps.method==='tools/call'&&corps.params
      if(appel&&['conversation','proposer_variantes','extraire_charte_ia'].includes(appel.name)){
        const charte=appel.name==='extraire_charte_ia'
        const {[charte?'fichiers':'references']:pieces,...reste}=appel.arguments??{}
        borner({...corps,params:{...appel,arguments:reste}})
        if(pieces!==undefined&&!(charte?Array.isArray(pieces)&&pieces.length<=maxReferences&&pieces.every(lireImage):referencesValides(pieces)))
          return res.writeHead(400).end()
      }else if(pathname==='/llm'&&llm&&corps.name==='extraire_charte'){
        const {fichiers,...reste}=corps.arguments??{}
        borner({...corps,arguments:reste})
        if(fichiers&&(!Array.isArray(fichiers)||fichiers.length>4||fichiers.some(v=>typeof v!=='string'||v.length>4*Math.ceil(tailleMax/3)+40)))return res.writeHead(400).end()
      }else if(pathname==='/llm'&&llm&&corps.name==='proposer_variantes'&&corps.arguments?.references){
        const {references,...reste}=corps.arguments
        borner({...corps,arguments:reste})
        if(!referencesValides(references))return res.writeHead(400).end()
      }else if(chat&&(Object.hasOwn(corps,'fichier')||Object.hasOwn(corps,'references'))){
        const {fichier,references,...reste}=corps
        borner(reste)
        if(references!==undefined?fichier!==undefined||!referencesValides(references):!lireImage(fichier))return res.writeHead(400).end()
      }else borner(corps)
      if(pathname==='/exporter-autonome'&&options.exporterAutonome){
        try{
          const html=await options.exporterAutonome(corps)
          return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Disposition':'attachment; filename="maquette-shape.html"','Cache-Control':'no-store'}).end(html)
        }catch(e){return res.writeHead(400,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({erreur:e.message}))}
      }
      if(pathname==='/exporter'&&options.exportation){
        try{
          const publication=await options.exportation.publier(corps)
          return res.writeHead(201,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(publication))
        }catch(e){
          return res.writeHead(400,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({erreur:e.message}))
        }
      }
      if(pathname==='/lectures'){
        if(!Array.isArray(corps)||!corps.length||corps.length>16||corps.some(a=>!lectures.has(a?.name)))return res.writeHead(400).end()
        const resultats=await Promise.all(corps.map(async a=>{
          try{return await client.callTool({name:a.name,arguments:a.arguments})}
          catch{return {isError:true,content:[{type:'text',text:JSON.stringify({erreur:{message:'Lecture indisponible.'}})}]}}
        }))
        return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(resultats))
      }
      if(pathname==='/mcp'){
        const m=serveurMcp(options)
        llm?.enregistrer?.(m)
        const t=new StreamableHTTPServerTransport({sessionIdGenerator:undefined})
        res.on('close',()=>m.close())
        await m.connect(t)
        return await t.handleRequest(req,res,corps)
      }
      let resultat
      if(pathname==='/outil') resultat=await client.callTool(corps,undefined,{timeout:130000})
      else if(pathname==='/conversation'&&conversation) resultat=await conversation(corps)
      else if(pathname==='/llm'&&corps.name==='apercu_variante'&&options.rendus?.lire(corps.arguments?.id))
        resultat={content:[{type:'text',text:JSON.stringify(options.rendus.lire(corps.arguments.id))}]}
      else if(pathname==='/llm'&&llm) resultat=await llm.appeler(corps)
      else return res.writeHead(404).end()
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(resultat))
    }catch{
      // Ni corps de requête ni réponse du fournisseur dans le journal.
      console.error('Requête refusée',req.method)
      if(!res.headersSent)res.writeHead(400)
      res.end('Requête impossible')
    }
  })
  serveur.once('listening',()=>{options.urlLocale='http://127.0.0.1:'+serveur.address().port+base})
  return serveur
}
