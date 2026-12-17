import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {PNG} from 'pngjs'
import {publication} from '../../packages/export/publier.mjs'

function atelier(t){
  const racine=mkdtempSync(join(tmpdir(),'shape-export-'))
  t.after(()=>rmSync(racine,{recursive:true,force:true}))
  const lecteur=join(racine,'lecteur'),dossier=join(racine,'hébergement'),dossierImages=join(racine,'images')
  for(const d of [lecteur,dossier,dossierImages])mkdirSync(d)
  writeFileSync(join(lecteur,'lecteur.html'),'<title>Lecteur</title>')
  const octets=PNG.sync.write({width:1,height:1,data:Buffer.from([0,72,66,255])})
  const image=createHash('sha256').update(octets).digest('hex').slice(0,16)+'.png'
  const source='/images/'+image
  const surface={
    surfaceId:'accueil',catalogId:'catalogue',components:[
      {id:'root',component:'Page',enfants:['titre','photo']},
      {id:'titre',component:'Titre',texte:{'@path':'/demo/titre'}},
      {id:'photo',component:'ContenuMedias',source}
    ],
    dataModel:{demo:{titre:'Edition initiale',interne:'DONNEE_INTERNE'},journal:'HORS_MAQUETTE'}
  }
  const options={coeur:{instantane:()=>structuredClone([{createSurface:surface}])},
    projet:{espace:'projet',revision:4,noms:[['accueil','Accueil']],liens:[],prd:'PRD_PRIVE'},
    theme:{mode:'officiel',styles:{},revision:0},dossierImages}
  const config={lecteur,dossier,adresse:'https://test.example/intranet/maquettes',ressourcesPage:()=>[source]}
  return {options,config,image,octets,surface}
}

test('Un instantané ne contient que les liaisons de la page, et chaque publication conserve sa version',async t=>{
  const {options,config,image,octets,surface}=atelier(t)
  writeFileSync(join(options.dossierImages,image),octets)
  const exportation=publication(options,config)
  assert.deepEqual(exportation.etat(),{destination:'https://test.example/intranet/maquettes/'})
  const args={espace:'projet',revision:4}
  const premier=await exportation.publier(args)
  surface.dataModel.demo.titre='Edition suivante'
  const second=await exportation.publier(args)
  function lire(url){
    const chemin=new URL(url).pathname
    assert.match(chemin,/^\/intranet\/maquettes\/maquette-[a-f0-9-]+\/$/)
    const d=join(config.dossier,chemin.split('/').at(-2))
    assert.deepEqual(readdirSync(d).sort(),['images','index.html','maquette.json'])
    assert.deepEqual(readFileSync(join(d,'images',image)),octets)
    const json=readFileSync(join(d,'maquette.json'),'utf8')
    assert.doesNotMatch(json,/PRD_PRIVE|DONNEE_INTERNE|HORS_MAQUETTE|espace/)
    return JSON.parse(json).pages[0].surface.dataModel
  }
  assert.notEqual(premier.url,second.url)
  assert.deepEqual(lire(premier.url),{demo:{titre:'Edition initiale'}})
  assert.deepEqual(lire(second.url),{demo:{titre:'Edition suivante'}})
})

test('Un projet périmé ou une image manquante laissent la destination vide et autorisent une relance',async t=>{
  const {options,config,image,octets}=atelier(t)
  const exportation=publication(options,config)
  await assert.rejects(exportation.publier({espace:'autre',revision:4}),/Le projet a changé/)
  await assert.rejects(exportation.publier({espace:'projet',revision:3}),/Le projet a changé/)
  await assert.rejects(exportation.publier({espace:'projet',revision:4}),/Ressource.*introuvable/)
  assert.deepEqual(readdirSync(config.dossier),[])
  writeFileSync(join(options.dossierImages,image),octets)
  await exportation.publier({espace:'projet',revision:4})
  assert.equal(readdirSync(config.dossier).length,1)
})
