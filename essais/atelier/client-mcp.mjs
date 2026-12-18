import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'

// Lancer le serveur livré, dans un projet jetable et sans fournisseur distant.
export async function avecServeur(fn,{seul=false,env={}}={}){
  const dossier=await mkdtemp(join(tmpdir(),'shape-mcp-'))
  const reservation=createServer().listen(0,'127.0.0.1')
  await once(reservation,'listening')
  const port=reservation.address().port
  await new Promise(resolve=>reservation.close(resolve))
  const url='http://127.0.0.1:'+port+(env.A2UI_BASE_PATH??'/')
  const service=spawn(process.execPath,['serveur.mjs',...seul?['--mcp']:[]],{
    env:{PATH:process.env.PATH,HOME:process.env.HOME,A2UI_SIMULATION:'1',A2UI_PORT:String(port),A2UI_DOSSIER:dossier,...env},
    stdio:['ignore','pipe','inherit']
  })
  const client=new Client({name:'verification-shape',version:'1'})
  const fin=once(service,'exit')
  try{
    if(!await Promise.race([once(service.stdout,'data'),fin.then(()=>false)]))throw Error('Échec du lancement de Shape')
    await client.connect(new StreamableHTTPClientTransport(new URL(url+'mcp')))
    const outils=[]
    let cursor
    do{
      const page=await client.listTools({cursor})
      outils.push(...page.tools)
      cursor=page.nextCursor
    }while(cursor)
    const appel=async(name,args={})=>{
      const r=await client.callTool({name,arguments:args})
      if(r.isError)throw Error(r.content[0].text)
      return JSON.parse(r.content[0].text)
    }
    return await fn({outils,client,appel,url})
  }finally{
    await client.close()
    service.kill()
    await fin
    await rm(dossier,{recursive:true,force:true})
  }
}
