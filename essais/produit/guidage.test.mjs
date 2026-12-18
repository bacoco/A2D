import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guiderPage} from '../../packages/llm/guidage.mjs'
function contexte(t){
  const appels=[],projet={active:'home',revision:4,mode:'Utiliser',pages:[{id:'home',nom:'Accueil'},{id:'sessions',nom:'Sessions'}]}
  const lire=async(n)=>{appels.push(n);return n==='lire_projet'?projet:n==='lire_contexte'?{version:2}:[{source:'home',element:'action_0',nom:'Choose a session',destination:'sessions'},{source:'sessions',element:'action_0',nom:'Continue',destination:'home'}]}
  const args={surfaceId:'home',version:2,revision:4,question:'Where to Choose a session?'}
  return {appels,projet,lire,args}
}
test('Une aide exacte désigne la commande de l’écran actif sans outil d’action',async t=>{
  const {appels,lire,args}=contexte(t);const r=await guiderPage(lire,undefined,args);assert.equal(r.cible.id,'action_0');assert.equal(r.options.length,1);assert.ok(appels.every(n=>n.startsWith('lire_')))
})
test('Une réponse de modèle invalide reste sans cible et une navigation concurrente est refusée',async t=>{
  const {projet,lire,args}=contexte(t);const modele={adresse:'http://127.0.0.1:1234/v1',modele:'test'}
  t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:'{"id":"autre"}'}}]}))
  const r=await guiderPage(lire,modele,{...args,question:'Où choisir une séance ?'});assert.equal(r.cible,undefined)
  t.mock.method(globalThis,'fetch',async()=>{projet.active='sessions';return Response.json({choices:[{message:{content:'{"id":"action_0"}'}}]})})
  await assert.rejects(guiderPage(lire,modele,{...args,question:'Où choisir une séance ?'}),/page a changé/)
})
