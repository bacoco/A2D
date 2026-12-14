import {essai} from './local.mjs'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const nom=process.argv[2]
assert.ok(['codex','claude'].includes(nom))
const cwd=await mkdtemp(tmpdir()+'/reprise-')
const {ALBERT_API_KEY}=process.env
delete process.env.ALBERT_API_KEY
try{
  const a=cwd+'/source.aiff',w=cwd+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Ça, remplace le texte par Mes demandes. [[slnc 1200]] Et ça, remplace le texte par Suivant.'])
  execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
  const audio=await readFile(w)
  await essai(async({trace,creer,ab,url,appel,llm})=>{
    await creer()
    const {prise}=await appel('demarrer_prise',{debut:0,type:'audio/wav'})
    const evenements=['titre','b_valider'].map((id,i)=>({instant:i?4450:1085,cible:{id},type:'click',version:1,fenetre:'essai'}))
    await appel('ajouter_gestes',{prise,evenements})
    for(let i=0;i<audio.length;i+=120000)await appel('ajouter_audio',{prise,index:i/120000,data:audio.subarray(i,i+120000).toString('base64')})
    const t=await llm('terminer_prise',{prise,fin:audio.length/32})
    console.log('Albert réel, son synthétique et clics rejoués',t.texte)
    assert.match(t.texte,/demandes.*suivant/is)
    assert.deepEqual(t.associations.map(s=>s.candidats.map(c=>c.cible.id)),[['titre'],['b_valider']])
    console.log('Cibles des deux segments',t.associations.map(s=>s.candidats[0].cible.id))
    const outils=['lire_prise','lire_surface','proposer_modifications','appliquer_modifications','annuler_modifications']
    const instruction='Utilise exclusivement les outils MCP atelier sans terminal. Sur surfaceId ecran, lis la dernière prise avec lire_prise et la surface. Propose les deux retouches dictées dans leur ordre avec proposer_modifications, version 1, sans le champ optionnel prise car tu interprètes toi-même les clics. Je valide explicitement ces deux renommages sur cette surface de test. Applique ensemble indices [0,1] avec appliquer_modifications, puis annule uniquement la première retouche avec annuler_modifications version 2 indices [0]. Réponds simplement terminé.'
    const mcp=url+'/mcp'
    const args=nom==='codex'?['exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only',
      '-c','mcp_servers.atelier.url="'+mcp+'"','-c','mcp_servers.atelier.enabled_tools='+JSON.stringify(outils),
      ...outils.flatMap(t=>['-c','mcp_servers.atelier.tools.'+t+'.approval_mode="approve"']),instruction]:
      ['-p',instruction,'--no-session-persistence','--strict-mcp-config','--mcp-config',JSON.stringify({mcpServers:{atelier:{type:'http',url:mcp}}}),
        '--tools','','--allowedTools',outils.map(t=>'mcp__atelier__'+t).join(',')]
    trace.length=0
    const execution=promisify(execFile)(nom,args,{cwd,timeout:180000})
    execution.child.stdin.end()
    await execution.catch(()=>{throw Error('Échec du client '+nom)})
    const appels=trace.join('').trim()
    console.log(nom,'appels MCP',appels.split('\n'))
    assert.match(appels,/lire_prise.*proposer_modifications.*appliquer_modifications.*annuler_modifications/s)
    const p=await appel('lire_proposition')
    const versions=await appel('versions')
    assert.deepEqual(versions[1].touches.sort(),['b_valider','titre'])
    assert.deepEqual(versions[2].touches,['titre'])
    for(const [op,v] of [['proposer',1],['appliquer',2],['annuler',3]])
      assert.ok(appels.includes('outil '+op+'_modifications '+p.proposition+' '+v))
    assert.deepEqual(p.acceptes,[1])
    assert.deepEqual(p.operations.map(o=>o.id),['titre','b_valider'])
    assert.match(p.operations[0].proprietes.texte,/^mes demandes$/i)
    assert.equal(p.version,3)
    await ab('open',url)
    await ab('wait','main h1')
    assert.equal(await ab('get','text','main h1'),'Suivi du dossier')
    assert.match(await ab('get','text','[data-enfant=b_valider]'),/^suivant$/i)
    console.log('Version 3, titre restauré et bouton renommé observés dans la page.')
  },{A2UI_TRACE:'1',ALBERT_API_KEY},true)
}finally{await rm(cwd,{recursive:true,force:true})}
