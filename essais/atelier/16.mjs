import {essai} from './local.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {COMPOSANTS,DONNEES} from '../../catalogues/dsfr/exemples.mjs'

const nom=process.argv[2]
assert.ok(['codex','claude','albert'].includes(nom))
const chat=nom==='albert'
const cwd=await mkdtemp(tmpdir()+'/parite-')
const {ALBERT_API_KEY}=process.env
delete process.env.ALBERT_API_KEY
try{
  await essai(async({trace,creer,ab,url,appel})=>{
    await creer()
    await ab('open',url+'/?editeur')
    await ab('wait','nav.outils select')
    await ab('wait','300')
    await ab('click','nav.outils button:nth-of-type(3)')
    await ab('click','main h1')
    await ab('fill','.inspecteur textarea','Mes demandes')
    await ab('wait','250')
    const contexte=await appel('lire_contexte')
    assert.equal(contexte.remarques.titre,'Mes demandes')
    assert.equal(contexte.selection[0].id,'titre')
    await ab('open','about:blank')
    trace.length=0
    const demande='Remplace uniquement le texte du titre sélectionné par le contenu exact de sa remarque. Ne modifie rien d’autre.'
    if(chat){
      await ab('open',url+'/?chat')
      await ab('wait','.conversation textarea')
      await ab('fill','.conversation textarea',demande)
      await ab('click','.conversation button')
      for(let i=0;i<100&&await ab('get','count','.assistant')==='0';i++)await ab('wait','1000')
      assert.match(await ab('get','text','.assistant'),/Version 2/)
    }else{
      const instruction='Utilise exclusivement les outils MCP atelier, sans terminal. Sur surfaceId ecran, appelle lire_contexte puis retoucher puis lire_surface pour vérifier. '+demande+' Réponds simplement terminé.'
      const mcp=url+'/mcp'
      const args=nom==='codex'?['exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only',
        '-c','mcp_servers.atelier.url="'+mcp+'"',
        '-c','mcp_servers.atelier.enabled_tools=["lire_contexte","retoucher","lire_surface"]',
        ...['lire_contexte','retoucher','lire_surface'].flatMap(t=>['-c','mcp_servers.atelier.tools.'+t+'.approval_mode="approve"']),instruction]:
        ['-p',instruction,'--no-session-persistence','--strict-mcp-config','--mcp-config',JSON.stringify({mcpServers:{atelier:{type:'http',url:mcp}}}),
          '--tools','','--allowedTools','mcp__atelier__lire_contexte,mcp__atelier__retoucher,mcp__atelier__lire_surface']
      try{
        const execution=promisify(execFile)(nom,args,{cwd,timeout:180000})
        execution.child.stdin.end()
        const {stdout}=await execution
        if(!trace.join('').includes('outil retoucher'))console.error(stdout.slice(-300))
      }catch(e){console.error('Échec du client',e.code,e.stderr?.slice(-250));throw Error('Échec du client '+nom)}
    }
    const appels=trace.join('').trim()
    console.log(nom,chat?'avec conversation':'conversation 404',appels.split('\n'))
    assert.match(appels,/outil lire_contexte.*outil retoucher/s)
    if(!chat)assert.match(appels,/outil retoucher.*outil lire_surface/s)
    const s=await appel('lire_surface')
    assert.deepEqual(s.dataModel,DONNEES)
    assert.deepEqual(s.components,COMPOSANTS.map(c=>c.id==='titre'?{...c,texte:'Mes demandes'}:c))
    assert.equal((await appel('versions')).length,2)
    await ab('open',url+'/?editeur')
    await ab('wait','main h1')
    assert.equal(await ab('get','text','main h1'),'Mes demandes')
    console.log('Version 2, composants comparés, titre observé dans la page.')
  },{A2UI_TRACE:'1',...(chat?{ALBERT_API_KEY}:{})},chat)
}finally{await rm(cwd,{recursive:true,force:true})}
