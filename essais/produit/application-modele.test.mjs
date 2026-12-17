import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdtemp,readFile,rm,writeFile,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {proposerLocal} from '../../packages/application/modele-local.mjs'

async function echange(t){
  const dossier=await mkdtemp(join(tmpdir(),'shape-modele-'))
  const id=randomUUID(),secret=randomUUID()
  const element={role:'button',texte:'Choisir',styles:{couleur:'rgb(0,0,0)',fond:'#fff',rayon:'0px'}}
  const contexte={id,element:{...element,styles:{...element.styles,autre:secret},url:secret},
    maquette:{texte:'Réserver',destination:secret},fichier:secret}
  const fichier=join(dossier,'demande.json')
  await writeFile(fichier,JSON.stringify(contexte))
  const appels=[]
  let resultat={texte:'Réserver',rayon:12}
  const serveur=createServer(async(req,res)=>{
    let corps=''
    for await(const b of req)corps+=b
    appels.push({route:req.url,cle:req.headers.authorization,corps})
    if(!resultat)return res.writeHead(307,{Location:'/autre'}).end()
    res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(resultat)}}]}))
  })
  t.after(async()=>{serveur.close();await rm(dossier,{recursive:true,force:true})})
  serveur.listen(0,'127.0.0.1')
  await once(serveur,'listening')
  const env={A2UI_BASE_URL:'http://127.0.0.1:'+serveur.address().port+'/v1',A2UI_MODEL:'essai',A2UI_API_KEY:secret,ALBERT_API_KEY:secret}
  const appeler=()=>proposerLocal(dossier,'Utilise le texte de la maquette et arrondis à 12 px',env)
  return {appeler,appels,env,id,secret,element,fichier,reponse:join(dossier,'reponse.json'),simuler:v=>{resultat=v}}
}

test('Modèle local simulé · contexte minimal, id lié par Shape et réponse sans écrasement',async t=>{
  const {appeler,appels,reponse,id,secret,element}=await echange(t)
  await appeler()
  const [{route,cle,corps}]=appels
  assert.equal(route,'/v1/chat/completions')
  assert.equal(cle,undefined)
  assert.ok(!corps.includes(secret)&&!corps.includes(id))
  const {model,messages}=JSON.parse(corps)
  assert.equal(model,'essai')
  const donnees=JSON.parse(messages[1].content)
  assert.deepEqual(donnees.element,element)
  assert.deepEqual(donnees.maquette,{texte:'Réserver'})
  assert.deepEqual(JSON.parse(await readFile(reponse,'utf8')),{id,texte:'Réserver',rayon:12})
  await assert.rejects(appeler,{code:'EEXIST'})
})

test('Modèle local · rejette champs libres, id imposé, valeurs hors limites et redirection',async t=>{
  const {appeler,appels,simuler,reponse}=await echange(t)
  for(const invalide of [{texte:'ok',fichier:'ailleurs'},{id:randomUUID(),texte:'ok'},{rayon:65},null]){
    simuler(invalide)
    await assert.rejects(appeler)
    await assert.rejects(readFile(reponse),{code:'ENOENT'})
  }
  assert.equal(appels.length,4)
})

test('Modèle local · aucun repli sur Albert, aucune lecture de demande par lien',async t=>{
  const {appeler,appels,env,fichier}=await echange(t)
  const base=env.A2UI_BASE_URL
  for(const adresse of [undefined,'https://exemple.invalid/v1','http://127.0.0.1@exemple.invalid/v1',base+'?jeton=x']){
    env.A2UI_BASE_URL=adresse
    await assert.rejects(appeler,/adresse locale/)
  }
  env.A2UI_BASE_URL=base
  await writeFile(fichier+'.copie',await readFile(fichier))
  await rm(fichier)
  await symlink(fichier+'.copie',fichier)
  await assert.rejects(appeler)
  assert.deepEqual(appels,[])
})
