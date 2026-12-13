import {essai} from './local.mjs'
import assert from 'node:assert/strict'
await essai(async({creer,ab,url,appel,trace,client})=>{
  await creer()
  await ab('open',url+'/?editeur&duo')
  await ab('wait','main h1')
  await ab('click','main h1')
  await ab('click','[aria-label=Propriétés]')
  await ab('wait','[data-structure=titre]')
  await ab("wait","500")
  await ab('eval','document.querySelector("[data-noeud=tableau] tbody tr:nth-of-type(2) td:nth-child(2)").scrollIntoView({block:"center",behavior:"instant"})')
  await ab('wait','300')
  const cellule='[data-noeud=tableau] tbody tr:nth-of-type(2) td:nth-child(2)'
  const point=JSON.parse(await ab('eval',`(()=>{const el=document.querySelector('${cellule}'),r=el.getBoundingClientRect()
    const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
    return [x,y,el.textContent,document.elementFromPoint(x,y).textContent,el.closest('tr').sectionRowIndex]})()`))
  console.log(point)
  assert.match(point[3],/Justificatif/)
  await ab('mouse','move',String(point[0]),String(point[1]))
  await ab('mouse','down')
  await ab('mouse','up')
  assert.match(await ab('get','text','.selection'),/tableau lignes\/1\/1/)
  await ab('eval','window.scrollTo({top:0,behavior:"instant"})')
  await ab('click','main h1')
  const descendre=async()=>{
    await ab('focus','[data-structure=titre]')
    await ab('press','Alt+ArrowDown')
    await ab('wait','400')
    return (await appel('versions')).length
  }
  assert.equal(await descendre(),1)
  await ab('find','role','button','click','--name','Déplacer','--exact')
  assert.equal(await descendre(),2)
  console.log('Déplacement au clavier bloqué puis accepté après activation.')
  assert.equal((await appel('etat_telecommande')).connectee,false)
  await ab('click','.fenetres button')
  await ab('tab','t2')
  await ab('wait','.prise')
  await ab('wait','400')
  const mouvement=await ab('eval','matchMedia("(prefers-reduced-motion:no-preference)").matches')
  const pulse=()=>ab('eval',`document.querySelector('.coeur').getAnimations().some(a=>a.playState==='running')`)
  assert.equal(await ab('get','count','.minuteur'),'0')
  assert.equal(await pulse(),'false')
  assert.equal(await ab('eval','parseFloat(getComputedStyle(document.querySelector(".veille")).borderRadius)>=16'),'true')
  const ordre=action=>appel('commander_telecommande',{action})
  assert.equal((await ordre('ouvrir_chat')).chat,true)
  assert.equal(await ab('is','visible','.conversation'),'true')
  assert.equal((await ordre('fermer_chat')).chat,false)
  assert.equal(await ab('is','visible','.conversation'),'false')
  assert.equal((await ordre('demander_micro')).invitation,true)
  await ab('wait','[role=alert]')
  assert.equal((await ordre('maintien')).statut,'Prêt')
  console.log('Discussion ouverte et repliée, invitation sans démarrage du micro.')
  await ab('eval',`navigator.mediaDevices.enumerateDevices=async()=>[]
    navigator.mediaDevices.getUserMedia=async()=>{throw Error()}
    navigator.mediaDevices.dispatchEvent(new Event('devicechange'));true`)
  await ab('wait','250')
  await ab('select','select.entree','autoriser')
  await ab('wait','--text','Autorisez le microphone')
  await ab('eval',`navigator.mediaDevices.getUserMedia=async()=>window.flux=new AudioContext().createMediaStreamDestination().stream
    navigator.mediaDevices.enumerateDevices=async()=>window.flux.active?[{kind:'audioinput',label:'Casque de test',deviceId:'casque'}]:[]
    true`)
  await ab('select','select.entree','autoriser')
  await ab('wait','250')
  assert.equal(await ab('eval','window.flux.active'),'false')
  assert.equal(await ab('get','count','select.entree option[value=casque]'),'1')
  await ab('eval',`navigator.mediaDevices.enumerateDevices=async()=>[{kind:'audioinput',label:'Casque de test',deviceId:'casque'}]
    navigator.mediaDevices.getUserMedia=async options=>{
      window.entree=options.audio.deviceId?.exact
      return new AudioContext().createMediaStreamDestination().stream
    }
    navigator.mediaDevices.dispatchEvent(new Event('devicechange'));true`)
  await ab('wait','250')
  await ab('select','select.entree','casque')
  assert.equal(await ab('get','count','.modes,.direct,.pause'),'0')
  for(const action of ['continu','envoyer','pause','reprendre']){
    const r=await client.callTool({name:'commander_telecommande',arguments:{surfaceId:'ecran',action}})
    assert.equal(r.isError,true)
  }
  await ab('focus','.prise')
  await ab('keydown',' ')
  await ab('wait','500');console.log(await ab('get','text','.micro > .commande strong'))
  await ab('wait','meter')
  assert.equal((await client.callTool({name:'commander_telecommande',arguments:{surfaceId:'ecran',action:'envoyer'}})).isError,true)
  await ab('press','Enter')
  assert.equal(await ab('get','text','.micro > .commande strong'),'Enregistrement')
  assert.equal(await ab('eval','window.entree==="casque"'),'true')
  assert.equal(await ab('is','enabled','select.entree'),'false')
  assert.equal(await pulse(),mouvement)
  const mesures=JSON.parse(await ab('eval',`new Promise(resolve=>{
    const coeur=document.querySelector('.coeur'),cadre=document.querySelector('.prise').getBoundingClientRect()
    const debut=performance.now(),largeurs=[],opacites=[]
    let ecart=0
    function relever(){
      const r=coeur.getBoundingClientRect()
      largeurs.push(r.width)
      opacites.push(Number(getComputedStyle(document.querySelector('.souffle')).opacity))
      ecart=Math.max(ecart,Math.abs((r.left+r.right-cadre.left-cadre.right)/2),Math.abs((r.top+r.bottom-cadre.top-cadre.bottom)/2))
      const variation=valeurs=>Math.max(...valeurs)-Math.min(...valeurs)
      if(performance.now()-debut<1100)requestAnimationFrame(relever)
      else resolve([variation(largeurs),variation(opacites),ecart])
    }
    relever()
  })`))
  console.log('Variation du diamètre en pixels, variation d’opacité, écart maximal au centre en pixels',mesures)
  assert.ok(mesures[2]<1)
  if(mouvement==='true')assert.ok(mesures[0]>2&&mesures[1]>.05)
  else assert.deepEqual(mesures.slice(0,2),[0,0])
  await ab('wait','3000')
  assert.match(trace.join(''),/demarrer_prise/)
  assert.doesNotMatch(trace.join(''),/apercu_audio|ajouter_audio|terminer_prise/)
  console.log('Espace maintenu, envoi MCP refusé, Entrée sans effet, aucun audio transmis.')
  await ordre('abandonner')
  await ab('keyup',' ')
  await ab('wait','--text','Prêt')
  assert.equal(await pulse(),'false')
  assert.equal(await ab('is','enabled','select.entree'),'true')
  console.log('Micro simulé. Maintien seul, abandon et arrêt de la pulsation vérifiés.')
},{A2UI_TRACE:'1'},true)
