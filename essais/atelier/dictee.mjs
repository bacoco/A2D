import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
const dir=await mkdtemp('/tmp/voix-')
try{
  const a=dir+'/source.aiff',w=dir+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Mets le titre en bleu. [[slnc 2500]]'])
  execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
  const son=(await readFile(w)).toString('base64')
  const {ALBERT_API_KEY}=process.env
  delete process.env.ALBERT_API_KEY
  await essai(async({creer,ab,url,appel})=>{
    await creer()
    await ab('open',url+'/?voix')
    await ab('wait','.prise')
    await ab('eval','window.son="";true')
    for(let i=0;i<son.length;i+=40000)await ab('eval','window.son+="'+son.slice(i,i+40000)+'";true')
    await ab('eval',`navigator.mediaDevices.getUserMedia=async()=>{
      const ctx=new AudioContext(),src=ctx.createBufferSource(),dest=ctx.createMediaStreamDestination()
      src.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(window.son),c=>c.charCodeAt(0)).buffer)
      src.connect(dest);window.parler=()=>src.start();return dest.stream
    };true`)
    await ab('tab','new',url+'/?editeur&duo')
    await ab('set','viewport','1280','900')
    await ab('wait','main h1')
    await ab('tab','t1')
    assert.equal(await ab('get','attr','.prise','aria-label'),'Maintenir pour parler')
    assert.equal(await ab('get','count','.direct input'),'0')
    const centre=JSON.parse(await ab('eval','(()=>{const r=document.querySelector(".prise").getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()'))
    await ab('click','.veille')
    await ab('wait','.veille[aria-pressed=true]')
    await ab('mouse','move',...centre.map(String))
    await ab('mouse','down')
    await ab('eval','parler();true')
    await ab('wait','meter')
    await ab('wait','3000')
    await ab('eval',`window.etapes=[]
      new MutationObserver(()=>{
        const etat=document.querySelector('.signal strong').innerText
        if(etapes.at(-1)?.[0]!==etat)etapes.push([etat,!!document.querySelector('.traitement')])
      }).observe(document.querySelector('.commande'),{subtree:true,childList:true,characterData:true});true`)
    await ab('mouse','up')
    await ab('wait','--text','Prêt')
    const etapes=JSON.parse(await ab('eval','etapes'))
    console.log('Étapes et présence de l’animation',etapes)
    assert.deepEqual(etapes.filter(([etat])=>etat!=='Enregistrement'),[
      ['En cours de transcription',true],['Analyse de la demande',true],['Mise à jour',true],['Prêt',false]])
    const p=await appel('lire_prise')
    console.log('Maintien relâché, voix simulée et Albert réel',p.transcription.texte,JSON.stringify(p.interpretation))
    assert.equal((await appel('versions')).length,2)
    await ab('tab','t2')
    await ab('wait','--text','Annuler ce changement')
    const couleur=()=>ab('eval','getComputedStyle(document.querySelector("main h1")).color')
    console.log('Titre après relâchement',await couleur())
    assert.equal(await couleur(),'"rgb(0, 0, 145)"')
    assert.doesNotMatch(await ab('get','text','.decisions'),/[{}]/)
    await appel('appliquer_dictee',{version:1,tour:1,prise:p.prise},true)
    await ab('click','.decisions button')
    await ab('wait','500')
    assert.equal(await couleur(),'"rgb(22, 22, 22)"')
    await ab('tab','t1')
    await ab('focus','.prise')
    await ab('keydown',' ')
    await ab('wait','meter')
    await ab('wait','4500')
    assert.equal(await ab('get','text','.commande strong'),'Enregistrement')
    assert.equal((await appel('lire_prise')).taille,0)
    assert.equal((await appel('versions')).length,3)
    await ab('click','.abandon')
    await ab('keyup',' ')
    await ab('wait','--text','Prêt')
    assert.equal((await appel('versions')).length,3)
    console.log('Annulation et abandon sans nouvelle modification.')
  },{ALBERT_API_KEY},true)
}finally{await rm(dir,{recursive:true,force:true})}
