import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const albert=process.argv.includes('--albert')
const chemin=process.cwd()+'/essais/produit/planche.png'
await essai(async({ab,url,creer})=>{
  await creer()
  const envoyer=fichier=>fetch(url+'/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({demande:'Décris cette image',fichier})})
  assert.equal((await envoyer('data:image/jpeg;base64,'+await readFile(chemin,'base64'))).status,400)
  if(!albert){
    const r=await envoyer('data:image/png;base64,'+await readFile(chemin,'base64'))
    assert.match((await r.json()).texte,/ne lit pas/)
    console.log('Faux type refusé, fichier PNG de plus de 256 Kio reçu et modèle texte signalé.')
    return
  }
  await ab('open',url+'/?voix&duo')
  await ab('set','viewport','400','708')
  await ab('wait','.ajouter')
  await ab('click','.ajouter')
  await ab('wait','.joindre-planche')
  await ab('screenshot','/tmp/ajout-menu.png')
  await ab('upload','.pieces input[type=file]',chemin)
  await ab('wait','.piece-jointe img')
  await ab('fill','textarea','Sans modifier la page, décris en une phrase l’illustration dans le bandeau mauve de l’image jointe.')
  await ab('screenshot','/tmp/ajout-piece.png')
  await ab('press','Enter')
  await ab('wait','.prise .orbite')
  assert.equal(await ab('get','text','.prise'),'')
  await ab('screenshot','/tmp/ajout-attente.png')
  await ab('wait','--timeout','120000','.assistant')
  const resultat=await ab('get','text','.assistant')
  console.log('Après',resultat)
  assert.doesNotMatch(resultat,/HTTP|gemma|Réponse du modèle|non configuré|indisponible/i)
  assert.equal(await ab('get','count','.modele'),'0')
  await ab('screenshot','/tmp/ajout-fin.png')
},albert?{ALBERT_API_KEY:process.env.ALBERT_API_KEY}:{A2UI_VISION:'0'},true)
