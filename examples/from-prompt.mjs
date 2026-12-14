// Run from the repository root with a local Shape session open.
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {pathToFileURL} from 'node:url'

// Add a new flow. Never replace an existing page or one of its links.
// preparer_plan asks the configured model through the atelier's LLM module (/llm). Every other call is an MCP tool.
export async function generate(call,demande){
  if(!demande.trim())throw Error('Provide a brief in quotes.')
  const before=await call('lire_projet')
  const plan=await call('preparer_plan',{surfaceId:before.active||before.pages[0]?.id||'maquette',demande})
  if(plan.revision!==before.revision||!plan.pages.length)throw Error('Project changed or no new pages proposed.')
  const ids=new Set(plan.pages.map(p=>p.id))
  if(ids.size!==plan.pages.length||before.pages.some(p=>ids.has(p.id)))throw Error('Page ID conflict.')
  const fresh=plan.liens.filter(l=>ids.has(l.source))
  if(fresh.some(l=>!ids.has(l.destination)))throw Error('Review links outside this flow manually.')
  const project=await call('valider_plan',{revision:before.revision,pages:plan.pages,liens:[...before.liens,...fresh]})
  await call('piloter_page',{active:plan.pages[0].id,mode:'Utiliser'})
  return project
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const client=new Client({name:'shape-brief',version:'1.0.0'})
  const url=new URL('/mcp','http://127.0.0.1:'+Number(process.env.A2UI_PORT||5310))
  await client.connect(new StreamableHTTPClientTransport(url))
  try{
    const project=await generate(async(name,args={})=>{
      const r=name==='preparer_plan'?await (await fetch(new URL('/llm',url),{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name,arguments:args})})).json():await client.callTool({name,arguments:args},undefined,{timeout:120000})
      if(r.isError)throw Error(r.content[0].text)
      return JSON.parse(r.content[0].text)
    },process.argv.slice(2).join(' '))
    console.log(JSON.stringify({pages:project.pages,links:project.liens},null,2))
  }finally{await client.close()}
}
