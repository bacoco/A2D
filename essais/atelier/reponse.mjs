import {essai} from './local.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
const dir=await mkdtemp('/tmp/voix-')
const {ALBERT_API_KEY}=process.env
delete process.env.ALBERT_API_KEY
try{
  await essai(async({ab,url,appel})=>{
    await appel('creer_surface',{composants:suivi})
    await ab('open',url+'/?editeur&duo')
    await ab('wait','main h1')
    await ab('wait','nav.outils span')
    await ab('wait','350')
    await ab('click','main h1')
    await ab('wait','250')
    assert.equal((await appel('lire_contexte')).selection[0]?.id,'titre')
    await ab('click','.fenetres button')
    await ab('tab','t2')
    await ab('wait','.prise')
    await ab('set','viewport','400','617')
    let index=0
    async function parler(phrase,abandon=false){
      const a=dir+'/'+(++index)+'.aiff',w=a+'.wav'
      execFileSync('say',['-v','Thomas','-o',a,phrase])
      execFileSync('afconvert',['-f','WAVE','-d','LEI16@16000','-c','1',a,w])
      const son=(await readFile(w)).toString('base64')
      await ab('eval','window.son="";true')
      for(let i=0;i<son.length;i+=40000)await ab('eval','window.son+="'+son.slice(i,i+40000)+'";true')
      await ab('eval',`navigator.mediaDevices.getUserMedia=async()=>{
        const ctx=new AudioContext(),src=ctx.createBufferSource(),dest=ctx.createMediaStreamDestination()
        src.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(window.son),c=>c.charCodeAt(0)).buffer)
        window.duree=src.buffer.duration
        src.connect(dest);window.parler=()=>src.start();return dest.stream
      };true`)
      if(await ab('get','count','.veille')==='1'){
        await ab('click','.audio summary')
        await ab('click','.veille')
        await ab('click','.audio summary')
      }
      await ab('click','.prise')
      await ab('wait','.prise[aria-label^=Maintenir]')
      await ab('focus','.prise')
      await ab('keydown',' ')
      await ab('wait','meter')
      await ab('eval','parler();true')
      await ab('wait',String(Math.ceil(1000*Number(await ab('eval','window.duree'))+300)))
      if(abandon)await ab('click','.abandon')
      await ab('keyup',' ')
      for(let i=0;i<160&&await ab('get','text','.commande strong')!=='Prêt';i++)await ab('wait','1000')
      const p=await appel('lire_prise')
      console.log(abandon?'Réponse abandonnée':'Voix synthétique et Albert réel',p.transcription?.texte,JSON.stringify(p.interpretation))
      assert.doesNotMatch(p.interpretation?.question??'',/identifiant|\bid\b|JSON/i)
      return p
    }
    const origine=await parler('Change la couleur de cet élément.')
    assert.ok(origine.interpretation.question)
    assert.equal(origine.selection[0].id,'titre')
    await ab('click','.prise')
    await ab('wait','1800')
    // En duo, la question s’affiche dans la conversation ; la ligne d’état du micro reste vide.
    assert.equal(await ab('get','text','.micro > output'),'')
    assert.ok((await ab('eval',"[...document.querySelectorAll('.conversation section .assistant')].at(-1)?.textContent??''")).includes(origine.interpretation.question))
    assert.equal((await appel('lire_prise')).prise,origine.prise)
    assert.equal(await ab('get','count','.precision'),'0')
    assert.equal(await ab('is','visible','textarea[aria-label="Votre réponse"]'),'true')
    console.log('Clic bref ignoré, question et prise initiale conservées.')
    assert.equal((await parler('Rouge.',true)).prise,origine.prise)
    await ab('tab','t1')
    await ab('click','main p')
    await ab('tab','t2')
    const suite=await parler('En bleu, s’il te plaît.')
    assert.deepEqual(suite.selection,origine.selection)
    assert.equal(suite.historique[0].selection[0].id,'titre')
    assert.equal(suite.historique[0].question,origine.interpretation.question)
    assert.equal(suite.historique[0].texte,origine.transcription.texte)
    assert.equal((await appel('lire_surface')).components.find(c=>c.id==='titre').couleur,'bleu')
    const demande=await parler('Ajoute un composant en haut à droite dans le header.')
    assert.ok(demande.interpretation.question)
    if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/docs/captures/question.png')
    const reponse=await parler('Un logo cliquable pour mettre toute la page en mode nuit ou jour.')
    assert.equal(reponse.historique.length,1)
    const ajout=(await appel('lire_surface')).components.find(c=>c.component==='ParametresAffichage')
    assert.equal(ajout?.mode,'jourNuit')
    assert.match(ajout.id,/^ajout_/)
    await ab('tab','t1')
    await ab('find','role','button','click','--name','Utiliser','--exact')
    const bouton='.scene header button'
    await ab('wait',bouton)
    const verifier=()=>ab('eval',`(()=>{const b=document.querySelector('.scene header button'),r=b.getBoundingClientRect()
      return [b.title,document.documentElement.dataset.frTheme,getComputedStyle(document.querySelector('main h1')).color,
        getComputedStyle(document.querySelector('.scene')).backgroundColor,r.left>innerWidth/2,!!getComputedStyle(b,'::before').maskImage.match(/svg/)]})()`)
    const jour=JSON.parse(await verifier())
    await ab('click',bouton)
    await ab('wait','500')
    const nuit=JSON.parse(await verifier())
    console.log('Jour puis nuit',jour,nuit)
    assert.equal(nuit[1],'dark')
    assert.notEqual(jour[3],nuit[3])
    assert.equal(jour[4],true)
    assert.ok(jour[5]&&nuit[5])
    await ab('click',bouton)
    await ab('wait','500')
    assert.deepEqual(JSON.parse(await verifier()),jour)
    await ab('click','.decisions button')
    await ab('wait','400')
    assert.equal(await ab('get','count',bouton),'0')
    assert.equal((await appel('lire_surface')).components.length,suivi.length)
    assert.equal((await appel('lire_surface')).components.find(c=>c.id==='titre').couleur,'bleu')
    console.log('Retour au jour et annulation de l’ajout, titre conservé.')
  },{ALBERT_API_KEY},true)
}finally{await rm(dir,{recursive:true,force:true})}
