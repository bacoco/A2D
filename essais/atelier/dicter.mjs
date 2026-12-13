import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'

export async function dicter({ab,url,appel},phrase){
  const dir=await mkdtemp('/tmp/voix-')
  try{
    const a=dir+'/source.aiff',w=dir+'/prise.wav'
    execFileSync('say',['-v','Thomas','-o',a,phrase])
    execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
    const son=(await readFile(w)).toString('base64')
    await ab('open',url+'/?voix')
    await ab('wait','.prise')
    await ab('eval','window.son="";true')
    for(let i=0;i<son.length;i+=40000)await ab('eval','window.son+="'+son.slice(i,i+40000)+'";true')
    await ab('eval',`navigator.mediaDevices.getUserMedia=async()=>{
      const ctx=new AudioContext(),src=ctx.createBufferSource(),dest=ctx.createMediaStreamDestination()
      src.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(window.son),c=>c.charCodeAt(0)).buffer)
      window.duree=src.buffer.duration;src.connect(dest);window.parler=()=>src.start();return dest.stream
    };true`)
    await ab('tab','new',url+'/?editeur&duo')
    await ab('set','viewport','1280','900')
    await ab('wait','main h1')
    await ab('tab','t1')
    assert.equal(await ab('get','attr','.prise','aria-label'),'Maintenir pour parler')
    assert.equal(await ab('get','count','.direct input'),'0')
    await ab('click','.veille')
    await ab('wait','.veille[aria-pressed=true]')
    assert.equal((await appel('lire_prise')).active,false)
    const centre=JSON.parse(await ab('eval','(()=>{const r=document.querySelector(".prise").getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()'))
    await ab('mouse','move',...centre.map(String))
    await ab('mouse','down')
    await ab('wait','meter')
    await ab('eval','window.parler();true')
    const avant=await appel('lire_prise')
    assert.ok(avant.active)
    await ab('wait',String(Math.ceil(1000*Number(await ab('eval','window.duree'))+300)))
    assert.equal((await appel('lire_prise')).taille,0)
    assert.equal((await appel('versions')).length,1)
    await ab('mouse','up')
    for(let i=0;i<160&&await ab('get','text','.commande strong')!=='Prêt';i++)await ab('wait','1000')
    const p=await appel('lire_prise')
    console.log('Micro simulé préparé, Albert réel, envoi au relâchement',p.transcription.texte,JSON.stringify(p.interpretation))
    await ab('tab','t2')
    return p
  }finally{await rm(dir,{recursive:true,force:true})}
}
