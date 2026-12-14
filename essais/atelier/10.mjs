import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
const dir=await mkdtemp('/tmp/voix-')
try{
  const a=dir+'/source.aiff',w=dir+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Renomme ce titre. [[slnc 1600]] Déplace ce bouton.'])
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
    await ab('click','.prise')
    await ab('wait','500')
    console.log(await ab('get','text','.micro'))
    assert.equal((await appel('lire_prise')).active,true)
    await ab('click','.micro > .abandon')
    await ab('wait','300')
    assert.deepEqual(await appel('lire_prise'),{active:false})
    await ab('click','.prise')
    await ab('wait','meter')
    await ab('wait','400')
    const niveau=Number(await ab('eval','document.querySelector("meter").value'))
    console.log('Amplitude',niveau)
    assert.ok(niveau>0)
    await ab('tab','new',url)
    await ab('wait','main h1')
    await ab('wait','5100')
    await ab('tab','t1')
    await ab('click','.prise')
    await ab('wait','--text','Prêt')
    console.log('Micro simulé par fichier, Albert réel',await ab('get','text','output'))
    const prise=await appel('lire_prise')
    assert.match(prise.transcription.texte,/titre.*bouton/is)
    assert.ok(prise.fin-prise.debut>=5100)
  },{ALBERT_API_KEY},true)
}finally{await rm(dir,{recursive:true,force:true})}
