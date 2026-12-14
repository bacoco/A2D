import {essai} from './local.mjs'
import {execFileSync} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {associer} from '../../packages/mcp/dictee.mjs'
const dir=await mkdtemp(tmpdir()+'/dictee-')
try{
  const a=dir+'/source.aiff',w=dir+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Renomme ce titre. [[slnc 1600]] Déplace ce bouton.'])
  execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
  await essai(async({creer,appel,llm})=>{
    await creer()
    const {prise}=await appel('demarrer_prise',{debut:0,type:'audio/wav'})
    const evenements=['titre','b_valider'].map((id,i)=>({instant:i?3600:500,cible:{id},type:'click',version:1,fenetre:'essai'}))
    await appel('ajouter_gestes',{prise,evenements})
    await appel('ajouter_audio',{prise,index:0,data:(await readFile(w)).toString('base64')})
    const t=await llm('terminer_prise',{prise,fin:4050})
    console.log('Parole synthétique, clics simulés, Albert réel',JSON.stringify(t))
    assert.deepEqual(t.associations.map(s=>s.candidats[0].cible.id),['titre','b_valider'])
    const double=associer({transcription:{segments:[{debut:0,fin:4050}]},evenements:evenements.map(e=>({...e,ms:e.instant}))})
    const groupe=associer({transcription:t,evenements:[{type:'dessin',ms:500,dessin:{cibles:evenements.map(e=>e.cible)}}]})
    assert.match(groupe[0].question,/Préciser/)
    assert.match(double[0].question,/Préciser/)
    const r=await llm('interpreter_prise',{prise,consigne:''})
    console.log(r)
    assert.ok(r.question&&r.operations.length===0)
    const suite=await llm('interpreter_prise',{prise,consigne:'Renomme uniquement le titre en « Mes demandes ». Ignore le déplacement.'})
    console.log(JSON.stringify(suite))
    assert.deepEqual(suite.operations,[{operation:'retoucher',id:'titre',proprietes:{texte:'Mes demandes'}}])
    const lot=await appel('proposer_modifications',{prise,version:1,operations:suite.operations})
    await llm('interpreter_prise',{prise,consigne:'Demande-moi de préciser la destination avant toute opération.'})
    await appel('appliquer_modifications',{proposition:lot.proposition,version:1,indices:[0]},true)
    console.log('Ancienne proposition vocale refusée après précision.')
    assert.equal((await appel('versions')).length,1)
    await appel('appliquer_dictee',{version:1,prise,tour:suite.tour},true)
    const dernier=await llm('interpreter_prise',{prise,consigne:'Renomme uniquement le titre en « Mes demandes ». Ignore le déplacement.'})
    const resultat=await appel('appliquer_dictee',{version:1,prise,tour:dernier.tour})
    assert.equal(resultat.version,2)
    assert.equal((await appel('lire_surface')).components.find(c=>c.id==='titre').texte,'Mes demandes')
    await appel('appliquer_dictee',{version:1,prise,tour:dernier.tour},true)
    console.log('Module LLM pour la transcription et l’interprétation, MCP pour le reste. Précision remplacée refusée, dernière consigne appliquée, répétition refusée.')
  },{ALBERT_API_KEY:process.env.ALBERT_API_KEY},true)
}finally{await rm(dir,{recursive:true,force:true})}
