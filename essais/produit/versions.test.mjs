import {test} from 'node:test'
import {z} from 'zod'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {chmodSync,mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync,mkdirSync,symlinkSync,renameSync,readdirSync} from 'node:fs'
import {devNull,tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {executer} from '../../versions.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {persister} from '../../packages/mcp/persistance.mjs'
import {lireDossier,publier} from '../../packages/versions/dossiers.mjs'
import {verifierTheme,themes} from '../../packages/themes/theme.mjs'
import {navigable,nouvellePage,communs} from '../../catalogues/dsfr/page.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {gabarits} from '../../catalogues/dsfr/gabarits/index.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import ink from '../../examples/ink-club.json' with {type:'json'}
import theme from '../../examples/ink-club-theme.json' with {type:'json'}

const cli=fileURLToPath(new URL('../../versions.mjs',import.meta.url))
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==','base64')
const sha256=s=>createHash('sha256').update(s).digest('hex')

async function ouvrir(t,dossier){
  const options={coeur:new Coeur(doc,controle,undefined,communs),doc,exemples:{},navigable,nouvellePage,dossierImages:join(dossier,'images')}
  persister(options,dossier)
  const client=await clientLocal(options)
  t.after(()=>client.close())
  return async(name,args={})=>{
    const r=await client.callTool({name,arguments:args})
    assert.ok(!r.isError,r.content[0].text)
    return JSON.parse(r.content[0].text)
  }
}

function bureau(t){
  const racine=mkdtempSync(join(tmpdir(),'shape-versions-'))
  t.after(()=>rmSync(racine,{recursive:true,force:true}))
  const chemin=(...noms)=>join(racine,...noms)
  const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_NOSYSTEM:'1'}
  const git=(...args)=>execFileSync('git',['-c','user.name=Essai','-c','user.email=essai@example.invalid',...args],{cwd:chemin('depot'),env,encoding:'utf8'}).trim()
  function lancer(action,dossier,...args){
    if(action==='exporter'||action==='restaurer')args[0]=chemin(args[0])
    return executer([action,chemin(dossier),...args])
  }
  function refuser(...args){
    try{lancer(...args)}catch(e){return e.message}
    assert.fail('Refus attendu pour '+args.join(' '))
  }
  mkdirSync(chemin('depot'))
  git('init','--quiet','-b','main')
  const cliLocal=(...args)=>execFileSync(process.execPath,[cli,...args],{cwd:racine,encoding:'utf8',env})
  return {chemin,git,lancer,refuser,cliLocal}
}

test('Git local · deux exports identiques, une ligne pour le bouton, restauration des quatre pages et six liens par MCP',async t=>{
  const {chemin,git,lancer,refuser,cliLocal}=bureau(t)
  const appel=await ouvrir(t,chemin('atelier'))
  const plan=structuredClone(ink)
  plan.prd='Document privé'
  plan.brief='Consigne privée'
  plan.pages[0].donnees={exemple:'démonstration'}
  writeFileSync(chemin('point.png'),png)
  const {source}=await appel('ajouter_image',{chemin:chemin('point.png')})
  plan.pages[0].composants.find(c=>c.id==='visuel_0').source=source
  writeFileSync(chemin('atelier/images/ignore.png'),'Image privée')
  await appel('valider_plan',plan)
  await appel('modifier_theme',theme)
  await appel('modifier_theme',{surfaceId:'home',id:'action_0',light:{primary:'#123abc'}})
  await appel('placer_page',{surfaceId:'home',revision:1,x:14,y:75})
  const ecran=await appel('lire_surface',{surfaceId:'home'})
  const parcours=await appel('lire_parcours')
  const palette=await appel('lire_theme')
  const dossier='depot/mon projet/maquette'
  mkdirSync(chemin('depot/mon projet'))
  const exporter=()=>lancer('exporter','atelier',dossier,'--prd','docs/besoins.md')
  cliLocal('exporter','atelier',dossier,'--prd','docs/besoins.md')
  const avant=lireDossier(chemin(dossier))
  assert.equal(avant.size,7)
  const manifeste=JSON.parse(avant.get('shape.json'))
  assert.deepEqual(manifeste.prd,{references:['docs/besoins.md'],sha256:sha256(plan.prd)})
  assert.equal(manifeste.liens.length,6)
  assert.ok(manifeste.ressources.some(r=>r.source.startsWith('/assets/')))
  assert.deepEqual(avant.get(source.slice(1)),png)
  await appel('enregistrer_contexte',{surfaceId:'home',revision:0,version:1,remarques:{action_0:'Note privée'}})
  assert.match(exporter(),/identique/)
  assert.deepEqual(lireDossier(chemin(dossier)),avant)
  assert.doesNotMatch([...avant.values()].join(''),/privé|generation|revision|archive|contextes|propositions/)
  const enregistrer=titre=>{git('add','--','mon projet/maquette');git('commit','--quiet','-m',titre);return git('rev-parse','HEAD')}
  const original=enregistrer('Première maquette')
  await appel('retoucher',{surfaceId:'home',id:'action_0',proprietes:{libelle:'Réserver un atelier'}})
  exporter()
  const ecart=lancer('diff',dossier)
  assert.equal(git('diff','--name-only'),'mon projet/maquette/pages/home.json')
  assert.deepEqual(ecart.split('\n').filter(l=>/^[-+] /.test(l)).map(l=>l.slice(1).trim()),
    ['"libelle": "Choose a session",','"libelle": "Réserver un atelier",'])
  lancer('restaurer',dossier,'copieDisque')
  const disque=await ouvrir(t,chemin('copieDisque'))
  assert.deepEqual(await disque('lire_parcours'),await appel('lire_parcours'))
  const modifie=enregistrer('Bouton')
  assert.equal(lancer('diff',dossier,original,modifie),ecart)
  writeFileSync(chemin('depot/code'),'travail indexé')
  git('add','code')
  git('commit','--quiet','-m','Code seul')
  assert.equal(lancer('historique',dossier),modifie+' Bouton\n'+original+' Première maquette')
  writeFileSync(chemin('depot/code'),'autre changement')
  git('add','code')
  writeFileSync(chemin('depot/code'),'travail en cours')
  writeFileSync(chemin('depot/brouillon'),'non suivi')
  writeFileSync(chemin(dossier,'pages/home.json'),'modification locale')
  const etat=()=>[git('status','--porcelain'),git('diff'),git('diff','--cached'),git('rev-parse','HEAD'),git('branch','--show-current'),
    readFileSync(chemin('depot/brouillon'),'utf8'),readFileSync(chemin('atelier/atelier.json'),'utf8')]
  const initial=etat()
  refuser('exporter','atelier',dossier)
  refuser('restaurer',dossier,'atelier',original)
  refuser('restaurer',dossier,'copie','main')
  refuser('restaurer',dossier,'copie','HEAD~1')
  cliLocal('restaurer',dossier,'copie',original)
  assert.deepEqual(etat(),initial)
  const relire=await ouvrir(t,chemin('copie'))
  assert.equal((await relire('lire_projet')).pages.length,4)
  assert.deepEqual((await relire('lire_projet')).positions,{home:{x:14,y:75}})
  assert.deepEqual(await relire('lire_parcours'),parcours)
  assert.deepEqual(await relire('lire_surface',{surfaceId:'home'}),ecran)
  assert.deepEqual(await relire('lire_theme'),{...palette,revision:0})
  assert.deepEqual(await relire('lire_prd'),{})
  assert.deepEqual(readFileSync(chemin('copie',source)),png)
  lancer('exporter','copie','depot/retour')
  assert.deepEqual(lireDossier(chemin('depot/retour')),avant)
})

test('Refuser les travaux non enregistrés, les suppressions, les liens symboliques et les dossiers étrangers',async t=>{
  const {chemin,lancer,refuser,git}=bureau(t)
  const appel=await ouvrir(t,chemin('atelier'))
  await appel('valider_plan',ink)
  const dossier='depot/maquette'
  const exporter=(d=dossier)=>refuser('exporter','atelier',d)
  lancer('exporter','atelier',dossier)
  git('add','maquette')
  git('commit','--quiet','-m','Initial')
  await appel('retoucher',{surfaceId:'home',id:'action_0',proprietes:{libelle:'Suivant'}})
  const fichier=chemin(dossier,'pages/home.json')
  const original=readFileSync(fichier,'utf8')
  writeFileSync(fichier,'travail indexé')
  git('add','maquette')
  writeFileSync(fichier,original)
  assert.match(exporter(),/Index Git/)
  assert.equal(git('show',':maquette/pages/home.json'),'travail indexé')
  git('add','maquette')
  writeFileSync(chemin(dossier,'notes.txt'),'notes locales')
  assert.match(exporter(),/étranger/)
  assert.equal(readFileSync(chemin(dossier,'notes.txt'),'utf8'),'notes locales')
  rmSync(chemin(dossier,'notes.txt'))
  chmodSync(fichier,0o700)
  assert.match(exporter(),/exécutable/)
  chmodSync(fichier,0o600)
  const ancien=lireDossier(chemin(dossier))
  assert.throws(()=>publier(chemin(dossier),()=>writeFileSync(fichier,'changement pendant la préparation'),ancien),/changé/)
  assert.equal(readFileSync(fichier,'utf8'),'changement pendant la préparation')
  writeFileSync(fichier,original)
  renameSync(chemin(dossier),chemin('depot/autre'))
  assert.match(exporter(),/suppression/)
  git('add','-u','maquette')
  assert.match(exporter(),/suppression/)
  assert.ok(!existsSync(chemin(dossier)))
  mkdirSync(chemin('dehors'))
  symlinkSync(chemin('dehors'),chemin('depot/docs'),'dir')
  assert.match(exporter('depot/docs/maquette'),/symbolique/)
  assert.match(refuser('restaurer',dossier,'depot/docs/atelier','HEAD'),/symbolique/)
  assert.deepEqual(readdirSync(chemin('dehors')),[])
  assert.match(exporter('depot/.git/dossier'),/interdit/)
  renameSync(chemin('depot/autre'),chemin(dossier))
  renameSync(fichier,chemin('externe'))
  symlinkSync(chemin('externe'),fichier)
  assert.match(exporter(),/ordinaire/)
  assert.match(refuser('restaurer',dossier,'copie'),/ordinaire/)
  git('add','maquette')
  git('commit','--quiet','-m','Lien symbolique')
  assert.match(refuser('restaurer',dossier,'copie','HEAD'),/ordinaire/)
  assert.equal(readFileSync(chemin('externe'),'utf8'),original)
  assert.ok(!existsSync(chemin('copie')))
})

test('Un document incohérent ne laisse aucun atelier partiel',async t=>{
  const {chemin,lancer,refuser}=bureau(t)
  const appel=await ouvrir(t,chemin('atelier'))
  const plan=structuredClone(ink)
  writeFileSync(chemin('image.png'),png)
  const {source}=await appel('ajouter_image',{chemin:chemin('image.png')})
  plan.pages[0].composants.find(c=>c.id==='visuel_0').source=source
  await appel('valider_plan',plan)
  const dossier='depot/test'
  lancer('exporter','atelier',dossier)
  const modifier=(nom,changer)=>{
    const f=chemin(dossier,nom)
    const original=readFileSync(f)
    const document=JSON.parse(original)
    changer(document)
    writeFileSync(f,JSON.stringify(document))
    const erreur=refuser('restaurer',dossier,'copie')
    assert.ok(!existsSync(chemin('copie')))
    writeFileSync(f,original)
    return erreur
  }
  assert.match(modifier('shape.json',p=>p.liens[0].destination='inconnue'),/inconnu/)
  assert.match(modifier('shape.json',p=>p.pages[0].id='../atelier'),/invalide/)
  assert.match(modifier('pages/home.json',p=>p.createSurface.surfaceId='sessions'),/incohérente/)
  assert.match(modifier('theme.json',p=>p.styles['*']={light:{primary:'url(fichier)'},dark:{}}),/invalide/)
  writeFileSync(chemin(dossier,source),'faux')
  assert.match(refuser('restaurer',dossier,'copie'),/corrompue/)
  assert.ok(!existsSync(chemin('copie')))
  assert.ok(readdirSync(chemin()).every(k=>!k.startsWith('.shape-')))
})

test('La validation accepte les palettes et gabarits intégrés, y compris les valeurs propres à ces palettes',()=>{
  let palettes
  themes((nom,s,d,fn)=>{if(nom==='proposer_palettes')palettes=fn()},{},z.string())
  for(const style of [...Object.values(palettes),...Object.values(gabarits).map(g=>g.theme)]){
    const t={mode:'libre',styles:{'*':style}}
    assert.deepEqual(verifierTheme(t,gabarits),t)
  }
})
