import {spawn,execFile} from 'node:child_process'
import {once} from 'node:events'
import {promisify} from 'node:util'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import assert from 'node:assert/strict'
import {COMPOSANTS,DONNEES} from '../../catalogues/dsfr/exemples.mjs'

export async function essai(fn,env={},chat=false){
  const port=process.env.PORT_ESSAI??'5291'
  const url='http://127.0.0.1:'+port
  const serveur=spawn(process.execPath,['serveur.mjs',...(chat?[]:['--mcp'])],{env:{PATH:process.env.PATH,A2UI_PORT:port,...env},stdio:['ignore','pipe','inherit']})
  const client=new Client({name:'controle',version:'1'})
  let ouvert=false
  async function ab(...args){
    ouvert=true
    return (await promisify(execFile)('agent-browser',['--session','atelier'+port,...args])).stdout.trim()
  }
  async function appel(name,args={},erreur=false){
    const r=await client.callTool({name,arguments:{surfaceId:'ecran',...args}})
    assert.equal(!!r.isError,erreur,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  // Transcription, interprétation et plans : le module LLM, présent seulement sans --mcp.
  async function llm(name,args={},erreur=false){
    const rep=await fetch(url+'/llm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:{surfaceId:'ecran',...args}})})
    assert.equal(rep.status,200)
    const r=await rep.json()
    assert.equal(!!r.isError,erreur,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
  try{
    assert.equal(String((await Promise.race([once(serveur.stdout,'data'),once(serveur,'exit')]))[0]).trim(),url)
    await client.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp')))
    if(!chat)for(const route of ['/conversation','/llm'])assert.equal((await fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,404)
    const trace=[]
    serveur.stdout.on('data',b=>trace.push(b.toString()))
    await fn({trace,url,client,appel,llm,ab,creer:()=>appel('creer_surface',{composants:COMPOSANTS,donnees:DONNEES})})
  }finally{
    if(ouvert)await ab('close').catch(()=>{})
    await client.close()
    serveur.kill()
  }
}
