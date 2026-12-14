import {spawn} from 'node:child_process'
import {once} from 'node:events'

export async function design(agent,url,brief,assets){
  const task=[
    'Use only the Shape MCP tools. Build this interactive UI now in the empty project.',
    'Read lire_guide_design and lire_projet, then call valider_plan once with its revision and the full pages and liens.',
    'Each page has id (ASCII letters and underscores), nom, rubrique, description, sections [{titre,texte}], boutons (label strings) and optional visuels (keys from the catalog below).',
    'For a print or poster maker only, use the built-in poster tools: on each page set studio to artwork (painting picker), type (headline and subtitle inputs), color (ink and paper choices) or export (PNG download). Use the same short brand as rubrique throughout. Omit sections and visuels for these tools. Use a short title, one short instruction and up to two navigation buttons, next first. The download control is built in.',
    'For every button add a link {source:page id,element:action_0 for the first button, action_1 for the second etc.,destination:target page id}. Put the home page first. Use English unless requested otherwise.',
    'Check lire_parcours. The launcher handles the windows. Reply in one short line.',
    'Available artwork keys: '+JSON.stringify(assets),brief
  ].join('\n')
  const tools=['lire_guide_design','lire_projet','valider_plan','lire_parcours']
  const args=agent==='claude'
    ? ['-p',task,'--no-session-persistence','--strict-mcp-config','--mcp-config',JSON.stringify({mcpServers:{shape:{type:'http',url}}}),
       '--tools','','--allowedTools',...tools.map(t=>'mcp__shape__'+t)]
    : ['exec','--ephemeral','--sandbox','read-only','-c','mcp_servers.shape.url='+JSON.stringify(url),
       '-c','mcp_servers.shape.enabled_tools='+JSON.stringify(tools),
       ...tools.flatMap(t=>['-c','mcp_servers.shape.tools.'+t+'.approval_mode="approve"']),task]
  const child=spawn(agent,args,{stdio:['ignore','inherit','inherit']})
  const [code]=await once(child,'exit')
  if(code!==0)throw Error(agent+' did not finish. Check your CLI login and permissions.')
}

export async function verify(call){
  const {pages,liens}=await call('lire_projet')
  if(!pages.length)throw Error('The agent did not create any pages.')
  const controls=await call('lire_parcours')
  const ids=new Set(pages.map(p=>p.id))
  const reached=new Set([pages[0].id])
  for(const id of reached){
    for(const c of controls.filter(c=>c.source===id)){
      if(!c.destination)throw Error('Unlinked control: '+id+'/'+c.element)
      if(ids.has(c.destination))reached.add(c.destination)
    }
  }
  if(reached.size!==ids.size)throw Error('Unreachable pages: '+[...ids].filter(id=>!reached.has(id)).join(', '))
  if(liens.some(l=>!controls.some(c=>c.source===l.source&&c.element===l.element&&c.destination===l.destination)))
    throw Error('A link has no matching control.')
  await call('piloter_page',{active:pages[0].id,mode:'Utiliser'})
  console.log(pages.length+' pages · '+liens.length+' links')
  for(const p of pages)console.log(p.nom+' → '+liens.filter(l=>l.source===p.id).map(l=>pages.find(x=>x.id===l.destination)?.nom??l.destination).join(', '))
  return pages[0].id
}
