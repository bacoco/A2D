import {execFile,spawn} from 'node:child_process'
import {once} from 'node:events'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
const enfant=spawn(process.execPath,['serveur.mjs'],{env:{PATH:process.env.PATH,A2UI_PORT:'5191'}})
const ab=async(...a)=>(await promisify(execFile)('agent-browser',['--session','a2dsfr-affichage-'+process.pid,...a])).stdout.trim()
try{
  const [sortie]=await Promise.race([once(enfant.stdout,'data'),once(enfant,'exit')])
  const url=String(sortie).trim()
  assert.equal(url,'http://127.0.0.1:5191')
  const composants=[{id:'root',component:'Page',enfants:['a','b']},...['a','b'].map(id=>({id,component:'ParametresAffichage'}))]
  const rep=await fetch(url+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({name:'creer_surface',arguments:{surfaceId:'double',composants}})})
  assert.ok(!(await rep.json()).isError)
  await ab('open',url+'/?direct')
  await ab('wait','main button')
  assert.equal(await ab('eval','document.querySelectorAll("#fr-theme-modal").length'),'1')
  for(const id of ['a','b']){
    await ab('click','[data-noeud='+id+'] button')
    await ab('wait','dialog[open] .fr-display')
    assert.equal(await ab('eval','document.querySelector("dialog[open]").id'),'"fr-theme-modal"')
    await ab('click','dialog[open] .fr-btn--close')
    await ab('wait','500')
    assert.equal(await ab('eval','document.querySelector("dialog[open]")===null'),'true')
    console.log('Déclencheur',id,'ouverture et fermeture de la modale unique')
  }
}finally{enfant.kill();await ab('close')}
