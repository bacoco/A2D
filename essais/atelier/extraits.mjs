import {execFileSync} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {transcrire} from '../../packages/llm/transcrire.mjs'
import {ecoute} from '../../packages/llm/modele.mjs'

const dir=await mkdtemp(tmpdir()+'/extraits-')
try{
  const a=dir+'/source.aiff',w=dir+'/prise.wav'
  execFileSync('say',['-v','Thomas','-o',a,'Renomme ce titre. [[slnc 1600]] Déplace ce bouton.'])
  execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
  // Hypothèse expérimentale pour deux gestes à 500 et 3 600 ms.
  const milieu=(500+3600)/2
  for(const [debut,fin,attendu] of [[0,milieu,/titre/i],[milieu,4050,/bouton/i]]){
    const extrait=dir+'/extrait.wav'
    execFileSync('python3',['-c',`import wave,sys
with wave.open(sys.argv[1]) as f, wave.open(sys.argv[2],'wb') as g:
    g.setparams(f.getparams())
    f.setpos(16*int(sys.argv[3]))
    g.writeframes(f.readframes(16*(int(sys.argv[4])-int(sys.argv[3]))))`,w,extrait,String(debut),String(fin)])
    const r=await transcrire(await readFile(extrait),'audio/wav',ecoute(process.env))
    console.log('Albert réel, extrait synthétique en ms',debut,fin,r.texte)
    assert.match(r.texte,attendu)
  }
}finally{await rm(dir,{recursive:true,force:true})}
