import test from 'node:test'
import {get} from 'node:http'
import assert from 'node:assert/strict'
import {http} from '../../packages/mcp/http.mjs'

test('Le serveur sous un préfixe sert les outils et les flux, et contrôle toujours l’origine et l’hôte',async t=>{
  const options={base:'/outils/forme/',originePublique:'https://exemple.fr',vues:new Map(),
    coeur:{instantane:()=>[],ecouter:()=>()=>{}}}
  const serveur=http(options,{callTool:async ({name})=>({name})})
  await new Promise(resolve=>serveur.listen(0,'127.0.0.1',resolve))
  t.after(()=>{serveur.closeAllConnections();serveur.close()})
  const local='http://127.0.0.1:'+serveur.address().port
  const adresse=local+options.base
  const envoyer=(origin,url=adresse+'outil')=>fetch(url,{method:'POST',
    headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({name:'lire_projet',arguments:{}})})
  assert.equal((await fetch(local+'/atelier')).status,404)
  assert.equal((await fetch(local+'/outils/forme-bis/atelier')).status,404)
  assert.equal((await (await fetch(adresse+'atelier')).json()).atelier,'a2dsfr.duo')
  assert.deepEqual(await (await envoyer(options.originePublique)).json(),{name:'lire_projet'})
  assert.equal((await envoyer(local)).status,200)
  assert.equal((await envoyer('https://exemple.fr.invalid')).status,403)
  assert.equal((await envoyer(options.originePublique,local+'/outil')).status,404)
  const sonde={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'lire_projet'})}
  assert.equal((await fetch(local+'/outil',sonde)).status,200)
  sonde.headers['X-Forwarded-For']='127.0.0.1'
  assert.equal((await fetch(local+'/outil',sonde)).status,404)
  const statut=await new Promise((resolve,reject)=>{
    get(adresse+'atelier',{headers:{Host:'exemple.fr'}},r=>{r.resume();resolve(r.statusCode)}).on('error',reject)
  })
  assert.equal(statut,403)
  for(const [route,message] of [['flux','[]'],['telecommande?surface=a&fenetre=b','{"pret":true}']]){
    const flux=await fetch(adresse+route,{signal:AbortSignal.timeout(3000)})
    assert.equal(flux.headers.get('content-type'),'text/event-stream')
    const lecteur=flux.body.getReader()
    assert.equal(new TextDecoder().decode((await lecteur.read()).value),'data: '+message+'\n\n')
    await lecteur.cancel()
  }
})

test('Le montage par défaut reste à la racine et les origines ambiguës sont refusées',async t=>{
  const {cheminBase,originePublique}=await import('../../packages/base.mjs')
  assert.equal(cheminBase(),'/')
  assert.equal(cheminBase('/outils/forme/'),'/outils/forme/')
  for(const chemin of ['','//','/../','/forme','/forme//','/a?b/','https://exemple.fr/'])
    assert.throws(()=>cheminBase(chemin))
  assert.equal(originePublique(),undefined)
  assert.equal(originePublique('https://exemple.fr:444'),'https://exemple.fr:444')
  for(const origine of ['http://exemple.fr','https://exemple.fr/forme','https://exemple.fr/','*'])
    assert.throws(()=>originePublique(origine))
  const serveur=http({},{}).listen(0,'127.0.0.1')
  await new Promise(resolve=>serveur.once('listening',resolve))
  t.after(()=>serveur.close())
  const url='http://127.0.0.1:'+serveur.address().port+'/atelier'
  assert.equal((await fetch(url)).status,200)
  assert.equal((await fetch(url,{headers:{origin:'https://exemple.fr'}})).status,403)
})

test('L’adresse publique ouvre ensemble la maquette et la télécommande du même projet',async t=>{
  const serveur=http({base:'/outils/forme/',originePublique:'https://exemple.fr'},{},{conversation:async()=>({})})
  await new Promise(resolve=>serveur.listen(0,'127.0.0.1',resolve))
  t.after(()=>serveur.close())
  const url='http://127.0.0.1:'+serveur.address().port+'/outils/forme/'
  const reponse=await fetch(url)
  assert.equal(reponse.status,200)
  const html=await reponse.text()
  const sources=[...html.matchAll(/<iframe [^>]*src="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&'),url).href)
  assert.deepEqual(sources,[url+'?editeur&duo&surface=maquette',url+'?voix&duo&surface=maquette'])
})

test('Un aperçu de variante sans ses paramètres ne charge jamais l’atelier Duo',async t=>{
  for(const base of ['/','/outils/forme/']){
    const serveur=http({base,originePublique:'https://exemple.fr'},{},{conversation:async()=>({})})
    await new Promise(resolve=>serveur.listen(0,'127.0.0.1',resolve))
    t.after(()=>serveur.close())
    const adresse='http://127.0.0.1:'+serveur.address().port+base+'apercu-variante'
    for(const suffixe of ['','?capture=ecran','?essai=version','/','/?capture=ecran','/?essai=version']){
      const rep=await fetch(adresse+suffixe)
      assert.equal(rep.status,400)
      assert.equal(rep.headers.get('cache-control'),'no-store')
      assert.match(await rep.text(),/Aperçu indisponible/)
    }
  }
})

test('Une lecture rejetée ne prive pas les autres fenêtres de leur réponse',async t=>{
  const serveur=http({},{callTool:async ({name})=>{
    if(name==='lire_surface')throw Error('Page retirée')
    return {name}
  }})
  await new Promise(resolve=>serveur.listen(0,'127.0.0.1',resolve))
  t.after(()=>serveur.close())
  const r=await fetch('http://127.0.0.1:'+serveur.address().port+'/lectures',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify([{name:'lire_projet'},{name:'lire_surface'},{name:'versions'}]),signal:AbortSignal.timeout(3000)})
  assert.equal(r.status,200)
  const [projet,erreur,versions]=await r.json()
  assert.deepEqual(projet,{name:'lire_projet'})
  assert.equal(erreur.isError,true)
  assert.deepEqual(versions,{name:'versions'})
})
