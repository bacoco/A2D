import {essai} from './local.mjs'
import assert from 'node:assert/strict'
import {dicter} from './dicter.mjs'
const {ALBERT_API_KEY}=process.env
delete process.env.ALBERT_API_KEY
await essai(async({creer,ab,url,appel})=>{
  await creer()
  const p=await dicter({ab,url,appel},'Ajoute en bas de page un accordéon intitulé Informations pratiques. À l’intérieur, écris le texte suivant. Ouvert le lundi.')
  assert.equal((await appel('versions')).length,2)
  const {components}=await appel('lire_surface')
  const ajout=components.find(c=>c.component==='Accordeon'&&/information[s]? pratique[s]?/i.test(c.titre))
  assert.ok(ajout)
  assert.ok(p.transcription.texte.toLowerCase().includes(ajout.titre.toLowerCase()))
  assert.equal(components.find(c=>c.id==='root').enfants.at(-1),ajout.id)
  assert.equal(components.find(c=>c.id===ajout.enfants[0]).component,'Texte')
  await ab('find','role','button','click','--name','Utiliser','--exact')
  await ab('click','[data-noeud='+ajout.id+'] button')
  await ab('wait','600')
  assert.match(await ab('get','text','[data-noeud='+ajout.id+']'),/lundi/i)
  assert.equal(await ab('is','visible','[data-noeud='+ajout.enfants[0]+'] p'),'true')
  console.log('Accordéon ouvert et contenu visible, sans validation ni saisie.')
},{ALBERT_API_KEY},true)
