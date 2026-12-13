import {essai} from './local.mjs'
import {mkdtemp,rm,stat,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const dossier=await mkdtemp(tmpdir()+'/atelier-')
const env={A2UI_DOSSIER:dossier}
try{
  await essai(async({creer,appel})=>{
    await creer()
    await appel('retoucher',{id:'titre',proprietes:{texte:'Persistant'}})
    await appel('enregistrer_contexte',{revision:0,version:2,remarques:{titre:'Vérifier'}})
  },env)
  assert.equal((await stat(dossier+'/atelier.json')).mode&0o777,0o600)
  await essai(async({appel,ab,url})=>{
    await ab('open',url)
    await ab('wait','main h1')
    assert.equal(await ab('get','text','main h1'),'Persistant')
    assert.equal((await appel('lire_contexte')).remarques.titre,'Vérifier')
    assert.equal((await appel('versions')).length,2)
    await appel('annuler')
    await ab('wait','--text','Suivi du dossier')
    console.log('Après redémarrage, titre et remarque conservés, annulation visible.')
  },env)
  await essai(async({appel})=>{
    assert.equal((await appel('versions')).length,3)
    assert.equal((await appel('lire_surface',{id:'titre'})).components[0].texte,'Suivi du dossier')
    const erreur=await appel('retoucher',{id:'titre',proprietes:{niveau:10}},true)
    console.log(erreur)
    assert.equal(erreur.erreur.composantId,'titre')
    const chemin=dossier+'/atelier.json'
    const {mkdir}=await import('node:fs/promises')
    await mkdir(chemin+'.verrou')
    await appel('retoucher',{id:'titre',proprietes:{texte:'Concurrent'}},true)
    await rm(chemin+'.verrou',{recursive:true})
    const etat=JSON.parse(await readFile(chemin,'utf8'))
    await writeFile(chemin,JSON.stringify({...etat,generation:'externe'}))
    await appel('retoucher',{id:'titre',proprietes:{texte:'Conflit'}},true)
    assert.equal((await appel('versions')).length,3)
    console.log('Conflit de sauvegarde refusé sans nouvelle version.')
    console.log('Troisième démarrage, annulation conservée.')
  },env)
}finally{await rm(dossier,{recursive:true,force:true})}
