import {commande,environnement} from '../../navigateur.mjs'
import {essai} from './local.mjs'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'

await essai(async({url,appel,client})=>{
  const port=new URL(url).port
  const env={...environnement(),A2UI_PORT:port,A2UI_DOSSIER:''}
  const session='a2dsfr-duo-'+port
  const ab=(...args)=>execFileSync(process.execPath,[commande,'--session',session,...args],{env,encoding:'utf8'}).trim()
  const lancer=async()=>{
    await promisify(execFile)(process.execPath,['atelier.mjs'],{env})
    const tabs=JSON.parse(ab('tab','list','--json')).data.tabs
    assert.equal(tabs.length,2)
    for(const vue of ['editeur','voix']){
      const t=tabs.find(t=>t.url===url+'/?'+vue+'&duo&surface=maquette')
      ab('tab',t.tabId)
      const cadre=JSON.parse(ab('eval','[outerWidth,outerHeight,outerHeight-innerHeight,window.opener!==null]'))
      console.log(vue,t.tabId,'largeur, hauteur, hauteur hors contenu, fenêtre fille',cadre)
      if(vue==='voix')assert.equal(cadre[0],400)
      assert.ok(cadre[2]>0&&cadre[2]<50)
    }
    assert.ok((await appel('etat_telecommande',{surfaceId:'maquette'})).connectee)
    return tabs.map(t=>t.tabId).sort()
  }
  try{
    const debut=await lancer()
    const r=await client.callTool({name:'capturer',arguments:{surfaceId:'maquette'}})
    const png=r.content.find(c=>c.type==='image')
    assert.ok(png&&png.data.startsWith('iVBORw0KGgo'))
    console.log('Capture PNG par MCP avec le navigateur local.')
    assert.deepEqual(await lancer(),debut)
    ab('tab','close')
    const suite=await lancer()
    ab('tab',debut[0])
    ab('tab','close')
    assert.ok((await lancer()).includes(suite[1]))
    ab('tab',JSON.parse(ab('tab','list','--json')).data.tabs.find(t=>t.url.includes('?editeur')).tabId)
    ab('click','.fenetres button')
    ab('wait','400')
    assert.equal(JSON.parse(ab('tab','list','--json')).data.tabs.length,2)
    console.log('Relance sans doublon et réouverture de chaque fenêtre vérifiées.')
  }finally{ab('close')}
},{},true)
