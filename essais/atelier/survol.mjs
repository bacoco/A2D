import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
const dir=await mkdtemp('/tmp/voix-')
try{
  const a=dir+'/source.aiff',w=dir+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Ça, renomme le titre Mes demandes. [[slnc 1000]] Et ça, renomme le bouton Confirmer.'])
  execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
  const son=(await readFile(w)).toString('base64')
  const {ALBERT_API_KEY}=process.env
  delete process.env.ALBERT_API_KEY
  await essai(async({creer,ab,url,appel})=>{
    await creer()
    await ab('open',url+'/?voix')
    await ab('wait','.prise')
    await ab('find','text','Continu','click','--exact')
    await ab('eval','window.son="";true')
    for(let i=0;i<son.length;i+=40000)await ab('eval','window.son+="'+son.slice(i,i+40000)+'";true')
    await ab('eval',`navigator.mediaDevices.getUserMedia=async()=>{
      const ctx=new AudioContext(),src=ctx.createBufferSource(),dest=ctx.createMediaStreamDestination()
      src.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(window.son),c=>c.charCodeAt(0)).buffer)
      src.connect(dest);src.start();return dest.stream
    };true`)
    await ab('tab','new',url+'/?editeur&duo')
    await ab('set','viewport','1280','900')
    await ab('wait','main h1')
    await ab('tab','t1')
    await ab('click','.prise')
    await ab('wait','meter')
    await ab('tab','t2')
    await ab('wait','500')
    await ab('hover','main h1')
    await ab('wait','3100')
    await ab('hover','[data-enfant=b_valider]')
    await ab('wait','3500')
    await ab('tab','t1')
    await ab('click','.prise')
    await ab('wait','--text','Prêt')
    const p0=await appel('lire_prise')
    console.log('Micro simulé, Albert réel',JSON.stringify(p0.associations))
    assert.ok(!p0.evenements.some(e=>e.type==='click'))
    assert.deepEqual(p0.associations.map(s=>s.candidats.map(c=>c.cible.id)),[['titre'],['b_valider']])
    assert.equal(await ab('get','count','.precision input'),'0')
    const p=await appel('lire_proposition')
    console.log(JSON.stringify(p.operations))
    assert.deepEqual(p.operations.map(o=>o.id),['titre','b_valider'])
    assert.equal((await appel('versions')).length,2)
    assert.deepEqual(p.acceptes,[0,1])
    await ab('tab','t2')
    await ab('wait','400')
    assert.match(await ab('get','text','main h1'),/^Mes demandes$/i)
    assert.match(await ab('get','text','[data-enfant=b_valider]'),/^Confirmer$/i)
    console.log('Modifications observées dans la maquette après application directe.')
  },{ALBERT_API_KEY},true)
}finally{await rm(dir,{recursive:true,force:true})}
