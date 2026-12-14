import {execFileSync} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {transcrire} from '../../packages/llm/transcrire.mjs'
import {ecoute} from '../../packages/llm/modele.mjs'

const dir=await mkdtemp(tmpdir()+'/dictee-')
try{
  const a=dir+'/source.aiff',w=dir+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Renomme ce titre. [[slnc 1600]] Déplace ce bouton.'])
  execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
  const audio=await readFile(w)
  const pcm=audio.subarray(audio.indexOf('data')+8)
  const silences=[]
  let debut
  for(let i=0;i<pcm.length-1;i+=2){
    if(Math.abs(pcm.readInt16LE(i))<80)debut??=i
    else{
      if(i-debut>32000)silences.push([debut/32,i/32])
      debut=undefined
    }
  }
  console.log('Parole synthétique, durée et silences de plus de 1 s en ms',pcm.length/32,silences)
  const r=await transcrire(audio,'audio/wav',ecoute(process.env))
  console.log('Albert réel',r)
  assert.match(r.texte,/titre.*bouton/is)
  assert.ok(r.segments.length>=2)
  const [un,deux]=r.segments
  assert.match(un.texte,/titre/i)
  assert.match(deux.texte,/bouton/i)
  assert.ok(un.debut<silences[0][0]&&deux.fin>silences[0][1])
  console.log('Écart entre segments en ms',deux.debut-un.fin,'Fin du premier au-delà du début du silence en ms',un.fin-silences[0][0])
}finally{await rm(dir,{recursive:true,force:true})}
