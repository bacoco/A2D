import {connecter} from './telecommande.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js'
import {serveurMcp} from './outils.mjs'
import {borner} from '../coeur/index.mjs'

export async function clientLocal(options){
  const [a,b]=InMemoryTransport.createLinkedPair()
  const client=new Client({name:'atelier',version:'0.0.0'},{capabilities:{extensions:{'org.a2ui/ui':{}}}})
  await serveurMcp(options).connect(a)
  await client.connect(b)
  return client
}
const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff'}
export function http(options,client,conversation){
  const {coeur}=options
  return createServer(async(req,res)=>{
    const origine='http://127.0.0.1:'+req.socket.localPort
    if(req.headers.host!==origine.slice(7)||(req.headers.origin&&req.headers.origin!==origine))
      return res.writeHead(403).end()
    const {pathname}=new URL(req.url,origine)
    try{
      if(req.method==='GET'&&pathname==='/atelier')
        return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({atelier:'a2dsfr.duo',profil:options.profil,conversation:!!conversation,albert:!!options.cle,modele:options.modele?.modele,vision:options.modele?.vision}))
      if(req.method==='GET'&&pathname==='/telecommande')return connecter(options,res,new URL(req.url,origine))
      if(req.method==='GET'&&pathname==='/flux'){
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
        const envoyer=messages=>res.write('data: '+JSON.stringify(messages)+'\n\n')
        envoyer(coeur.instantane())
        const oublier=coeur.ecouter(envoyer)
        res.on('close',oublier)
        return
      }
      if(req.method==='GET'&&(pathname==='/'||pathname==='/illustration.svg'||/^\/assets\/[\w.-]+$/.test(pathname))){
        const f=pathname==='/'?'index.html':pathname.slice(1)
        let donnees=await readFile('dist/'+f)
        if(f==='index.html'&&!conversation)donnees=donnees.toString().replace('<html','<html data-autonome')
        return res.writeHead(200,{'Content-Type':types[f.split('.').pop()]??'application/octet-stream'}).end(donnees)
      }
      if(req.method!=='POST')return res.writeHead(404).end()
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return res.writeHead(415).end()
      const blocs=[]
      let taille=0
      for await(const b of req){
        if((taille+=b.length)>262144)return res.writeHead(413).end()
        blocs.push(b)
      }
      const corps=JSON.parse(Buffer.concat(blocs).toString())
      borner(corps)
      if(pathname==='/mcp'){
        const m=serveurMcp(options)
        const t=new StreamableHTTPServerTransport({sessionIdGenerator:undefined})
        res.on('close',()=>m.close())
        await m.connect(t)
        return await t.handleRequest(req,res,corps)
      }
      let resultat
      if(pathname==='/outil') resultat=await client.callTool(corps,undefined,{timeout:130000})
      else if(pathname==='/conversation'&&conversation) resultat=await conversation(corps)
      else return res.writeHead(404).end()
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(resultat))
    }catch{
      if(!res.headersSent)res.writeHead(400)
      res.end('Requête impossible')
    }
  })
}
