import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {clientLocal,http} from '../../packages/mcp/http.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {navigable,nouvellePage,accueil} from '../../catalogues/dsfr/page.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'

// PNG 1×1 réel.
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==','base64')

test('Une image ajoutée par le MCP est servie aussitôt, sans reconstruction, et utilisable dans ContenuMedias',async t=>{
  const dossier=await mkdtemp(tmpdir()+'/shape-essai-')
  t.after(()=>rm(dossier,{recursive:true,force:true}))
  const coeur=new Coeur(doc,controle)
  const options={doc,coeur,exemples:{},navigable,nouvellePage,accueil,template:suivi,dossierImages:dossier+'/images'}
  const client=await clientLocal(options)
  t.after(()=>client.close())
  const appel=async(name,args={})=>{
    const r=await client.callTool({name,arguments:args})
    return [r.isError,JSON.parse(r.content[0].text)]
  }
  await writeFile(dossier+'/vue.png',png)
  const [erreur,ajout]=await appel('ajouter_image',{chemin:dossier+'/vue.png'})
  assert.equal(erreur,undefined)
  assert.match(ajout.source,/^\/images\/[0-9a-f]{16}\.png$/)
  // Même contenu sous un autre nom : même adresse, un seul fichier.
  await writeFile(dossier+'/copie.png',png)
  assert.equal((await appel('ajouter_image',{chemin:dossier+'/copie.png'}))[1].source,ajout.source)
  assert.deepEqual(await readdir(dossier+'/images'),[ajout.source.slice(8)])
  await writeFile(dossier+'/faux.png','pas une image')
  assert.equal((await appel('ajouter_image',{chemin:dossier+'/faux.png'}))[0],true)
  assert.equal((await appel('ajouter_image',{chemin:'vue.png'}))[0],true)

  const [refus,detail]=await appel('creer_surface',{surfaceId:'ecran',composants:[{id:'root',component:'Page',enfants:['visuel']},
    {id:'visuel',component:'ContenuMedias',source:ajout.source,alternative:'Point',legende:'Essai'}]})
  assert.equal(refus,undefined,JSON.stringify(detail))

  // Les projets anciens peuvent ne pas posséder d'espace. Une validation doit fonctionner et rester liée à sa version.
  delete options.projet.espace
  const version=coeur.versions('ecran').at(-1).numero
  const cible={chemin:dossier+'/vue.png',espace:'',surfaceId:'ecran',id:'visuel',version,alternative:'Point validé'}
  assert.equal((await appel('appliquer_image_proposee',cible))[0],undefined)
  assert.equal(coeur.lire('ecran').components.find(c=>c.id==='visuel').alternative,'Point validé')
  assert.equal((await appel('appliquer_image_proposee',cible))[0],true)

  const serveur=http(options,client).listen(0,'127.0.0.1')
  t.after(()=>serveur.close())
  await new Promise(r=>serveur.once('listening',r))
  const base='http://127.0.0.1:'+serveur.address().port
  const r=await fetch(base+ajout.source)
  assert.equal(r.status,200)
  assert.equal(r.headers.get('content-type'),'image/png')
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),png)
  assert.equal((await fetch(base+'/images/0000000000000000.png')).status,404)
  assert.equal((await fetch(base+'/images/../atelier.json')).status,404)
})

test('Sur un serveur publié, seuls les fichiers du dossier images du projet sont importables',async t=>{
  const dossier=await mkdtemp(tmpdir()+'/shape-import-')
  t.after(()=>rm(dossier,{recursive:true,force:true}))
  const {mkdir,symlink}=await import('node:fs/promises')
  const dossierImages=dossier+'/images'
  await mkdir(dossierImages)
  const client=await clientLocal({doc,coeur:new Coeur(doc,controle),exemples:{},dossierImages,originePublique:'https://exemple.fr'})
  t.after(()=>client.close())
  const importer=chemin=>client.callTool({name:'ajouter_image',arguments:{chemin}})
  await writeFile(dossier+'/autre.png',png)
  assert.equal((await importer(dossier+'/autre.png')).isError,true)
  await symlink(dossier+'/autre.png',dossierImages+'/lien.png')
  assert.equal((await importer(dossierImages+'/lien.png')).isError,true)
  await writeFile(dossierImages+'/vue.png',png)
  assert.equal((await importer(dossierImages+'/vue.png')).isError,undefined)
})
