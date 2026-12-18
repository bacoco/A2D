import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {commande,environnement} from '../../navigateur.mjs'
import {avecServeur} from './client-mcp.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const session='atelier-mcp-'+process.pid
const ab=async(...args)=>(await promisify(execFile)(process.execPath,[commande,'--session',session,...args],{env:environnement(),timeout:60000})).stdout.trim()
const dossier=await mkdtemp(join(tmpdir(),'shape-publication-'))
try{
  await avecServeur(async({appel,client,url})=>{
    await appel('valider_plan',plan)
    await appel('piloter_page',{active:'home',mode:'Utiliser'})
    const {espace,revision}=await appel('lire_projet')
    const fichier=await client.callTool({name:'exporter_autonome',arguments:{espace,revision}})
    assert.equal(fichier.content[1]?.type,'resource_link',fichier.content[0]?.text)
    const {uri}=fichier.content[1]
    const {contents:[{text}]}=await client.readResource({uri})
    assert(text.includes('shape-instantane')&&text.includes('Choose a session'))
    const livraison=await appel('publier_maquette',{espace,revision,confirmer:true})
    const dest=new URL(livraison.url)
    assert.equal(dest.hostname,'exemple.invalid')
    const publie=JSON.parse(await readFile(join(dossier,dest.pathname,'maquette.json'),'utf8'))
    assert.equal(publie.pages.length,4)
    console.log('HTML relu via resources/read et publication vérifiée dans un dossier jetable de quatre pages.')
    await ab('open',url+'?editeur&duo&surface=home')
    await ab('wait','--text','Continuer')
    await ab('eval','[...document.querySelectorAll("button")].find(b=>b.textContent.startsWith("Continuer")).click()')
    await ab('wait','--text','Choose a session')
    const {fenetres}=await appel('etat_enregistrement')
    assert.equal(fenetres.length,1)
    const envoyer=(action,args={})=>appel('commander_enregistrement',{fenetre:fenetres[0],action,...args})
    assert.equal((await envoyer('lire')).mode,'repos')
    await envoyer('commencer')
    await ab('wait','--text','Enregistrement · 0 étapes')
    await envoyer('pause')
    assert.equal((await envoyer('lire')).mode,'pause')
    await envoyer('reprendre')
    await ab('find','role','button','click','--name','Choose a session')
    await ab('wait','--text','Continue to sign-up')
    await envoyer('terminer')
    const {etapes}=await envoyer('lire')
    assert.equal(etapes.length,1)
    assert.equal(etapes[0].destination,'sessions')
    await envoyer('legender',{etape:etapes[0].id,texte:'Choisir la séance'})
    assert.equal((await envoyer('lire')).etapes[0].legende,'Choisir la séance')
    await ab('wait','--text','Guide du parcours')
    if(process.env.SHAPE_MEDIA)await ab('screenshot',join(process.env.SHAPE_MEDIA,'parcours-mcp.png'))
    await envoyer('fermer')
    assert.equal((await envoyer('lire')).mode,'repos')
    await ab('click','.parcours-commandes summary')
    await ab('find','role','button','click','--name','Étapes seules')
    await ab('wait','--text','Enregistrement · 0 étapes')
    await assert.rejects(envoyer('terminer'),/privées/)
    assert.deepEqual(await envoyer('lire'),{mode:'prise',local:true})
    console.log('Parcours piloté depuis MCP, clic réel enregistré, légende modifiée et prise manuelle protégée.')
  },{env:{A2UI_EXPORT_DIR:dossier,A2UI_EXPORT_URL:'https://exemple.invalid/'}})
}finally{
  await ab('close').catch(()=>{})
  await rm(dossier,{recursive:true,force:true})
}

// Les trois compositions sont simulées, leur rendu et le remplacement de page sont réels.
const colonne=(largeur,...blocs)=>({largeur,blocs})
const A={resume:'Lecture continue',lignes:[[colonne(12,'titre','intro','action_0')]]}
const B={resume:'Action à droite',lignes:[[colonne(8,'titre','intro'),colonne(4,'action_0')]]}
const C={resume:'Action au centre',alignement:'centre',lignes:[[colonne(12,'titre')],[colonne(12,'action_0','intro')]]}
const modele=createServer(async(req,res)=>{
  let corps=''
  for await(const b of req)corps+=b
  const p=corps.includes('Fais ressortir la hiérarchie visuelle.')?C:corps.includes('Facilite l’accès aux actions.')?B:A
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(p)}}]}))
}).listen(5188,'127.0.0.1')
await once(modele,'listening')
try{
  await avecServeur(async({appel,client})=>{
    const surfaceId='vente'
    await appel('valider_plan',{revision:0,pages:[{id:surfaceId,nom:'Atelier',description:'Une réservation simple pour découvrir les ateliers.',boutons:['Envoyer']}],liens:[]})
    const lire=()=>appel('lire_surface',{surfaceId})
    const avant=await lire()
    const {lot}=await appel('proposer_variantes',{surfaceId,demande:'Comparer trois variantes'})
    const fin=Date.now()+95000
    let cartes
    do{
      cartes=(await appel('lire_variantes',{lot,surfaceId})).propositions
      if(cartes.every(c=>c.id||c.erreur))break
      await new Promise(resolve=>setTimeout(resolve,300))
    }while(Date.now()<fin)
    assert.equal(cartes.filter(c=>c.id).length,3,JSON.stringify(cartes))
    assert.deepEqual(await lire(),avant)
    const id=cartes[1].id
    const rendu=await client.callTool({name:'image_variante',arguments:{id}})
    assert.equal(rendu.content[0].type,'image')
    const apercu=await appel('apercu_variante',{id})
    await appel('choisir_variante',{lot,surfaceId,id})
    assert.deepEqual((await lire()).components,apercu.components)
    assert.notDeepEqual((await lire()).components,avant.components)
    await assert.rejects(appel('choisir_variante',{lot,surfaceId,id}),/changé/)
    console.log('Trois variantes rendues, page inchangée avant choix, aperçu B appliqué, second choix périmé refusé.')
  },{env:{A2UI_VISION:'1'}})
}finally{modele.close()}
