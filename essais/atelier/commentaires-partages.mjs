import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import plan from '../../examples/ink-club.json' with {type:'json'}

const port=process.env.PORT_ESSAI??'16242',base='http://127.0.0.1:'+port,heberge='http://127.0.0.1:'+(Number(port)+1)
const dossier=await mkdtemp(join(tmpdir(),'shape-commentaires-')),destination=join(dossier,'publication'),preuves=resolve(process.env.SHAPE_MEDIA??'essais/commentaires')
await mkdir(destination);await mkdir(preuves,{recursive:true})
const statique=spawn('python3',['-u','-m','http.server',String(Number(port)+1),'--bind','127.0.0.1','--directory',destination],{stdio:['ignore','pipe','inherit']})
const finStatique=once(statique,'exit')
let serveur,ferme,chrome
async function lancer(){serveur=spawn(process.execPath,['serveur.mjs','--conserver'],{env:{PATH:process.env.PATH,AGENT_BROWSER_EXECUTABLE_PATH:process.env.CHROME_PATH,HOME:process.env.HOME,A2UI_PORT:port,A2UI_DOSSIER:join(dossier,'atelier'),A2UI_SIMULATION:'1',A2UI_EXPORT_DIR:destination,A2UI_EXPORT_URL:heberge},stdio:['ignore','pipe','inherit']});ferme=once(serveur,'exit');assert.equal(String((await Promise.race([once(serveur.stdout,'data'),ferme]))[0]).trim(),base)}
async function arreter(){if(serveur?.exitCode===null&&!serveur.signalCode){serveur.kill();await ferme}}
async function appel(name,args={},erreur=false){const r=await fetch(base+'/outil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args})});const j=await r.json();assert.equal(!!j.isError,erreur,j.content[0].text);return JSON.parse(j.content[0].text)}
const liens=()=>appel('lire_parcours').then(l=>l.map(({source,element,destination})=>({source,element,destination})))
try{
  await once(statique.stdout,'data');await lancer();const projet=await appel('valider_plan',plan);await appel('piloter_page',{active:'home',mode:'Utiliser'})
  const contexte=await appel('lire_contexte',{surfaceId:'home'});await appel('enregistrer_contexte',{surfaceId:'home',version:contexte.version,revision:contexte.revision,remarques:{titre:'Annotation locale'}})
  const publie=await fetch(base+'/exporter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({espace:projet.espace,revision:projet.revision})});assert.equal(publie.status,201);const {url}=await publie.json()
  await arreter()
  chrome=await chromium.launch({executablePath:process.env.CHROME_PATH??chromium.executablePath(),chromiumSandbox:true})
  const fichiers=[]
  for(const [i,texte] of ['Préciser que le choix est gratuit','Afficher la durée de la séance'].entries()){
    const c=await chrome.newContext({viewport:{width:1160,height:840},acceptDownloads:true});const p=await c.newPage();await p.goto(url)
    if(process.env.SHAPE_AVANT){await p.getByRole('button',{name:'Choose a session'}).waitFor();await p.screenshot({path:join(preuves,'avant.png')});break}
    const barre=p.locator('.lecteur-commentaires');await barre.getByRole('button',{name:'Commenter',exact:true}).click();await p.getByRole('button',{name:'Choose a session'}).click();await barre.getByLabel('Remarque').fill(texte);await barre.getByRole('button',{name:'Ajouter la remarque'}).click();await p.reload();await barre.getByRole('button',{name:/^Commenter/}).click();await barre.getByText(texte,{exact:true}).waitFor()
    assert.equal(new URL(p.url()).searchParams.get('page'),null)
    await barre.getByRole('button',{name:/Reprendre la navigation/}).click();await p.getByRole('button',{name:'Choose a session'}).click();await p.getByRole('button',{name:'Continue to sign-up'}).click();await p.getByLabel('Full name').fill('TEMOIN-COMMENTAIRE-123');await p.getByRole('button',{name:'Change session'}).click();await p.getByRole('button',{name:'Back'}).click()
    await barre.getByRole('button',{name:/Commenter/}).click();await p.screenshot({path:join(preuves,`lecteur-${i+1}.png`)})
    const d=p.waitForEvent('download');await barre.getByRole('button',{name:'Télécharger les commentaires'}).click();const fichier=join(preuves,`lecteur-${i+1}.json`);await (await d).saveAs(fichier);fichiers.push(fichier)
    const contenu=await readFile(fichier,'utf8');assert.doesNotMatch(contenu,/TEMOIN-COMMENTAIRE/);const json=JSON.parse(contenu);assert.equal(json.notes[0].ancre.page,'home');assert.equal(json.notes[0].ancre.composant,'action_0');assert.equal(json.projetId,projet.espace)
    await c.close()
  }
  if(!process.env.SHAPE_AVANT){
    await lancer();const remote=await chrome.newPage({viewport:{width:1160,height:840}});await remote.goto(base+'/?voix&duo&surface=home');await remote.getByRole('button',{name:'Pages',exact:true}).click()
    const panneau=remote.locator('.commentaires-partages');await panneau.locator('summary').click();await panneau.locator('input[type=file]').setInputFiles(fichiers[0]);await panneau.getByText('Préciser que le choix est gratuit',{exact:true}).waitFor();await panneau.locator('input[type=file]').setInputFiles(fichiers[0]);await panneau.locator('input[type=file]').setInputFiles(fichiers[1]);await panneau.getByText('Afficher la durée de la séance',{exact:true}).waitFor();assert.equal((await appel('lire_commentaires_partages')).length,2)
    assert.equal((await appel('lire_contexte',{surfaceId:'home'})).remarques.titre,'Annotation locale')
    const initial=await liens();const pages=await appel('lire_projet')
    await appel('deplacer_composant',{surfaceId:'home',id:'action_0',parent:'root',position:1})
    assert.ok((await appel('lire_commentaires_partages')).every(n=>n.etat==='déplacé'))
    await panneau.getByRole('button',{name:'Actualiser les cibles'}).click();await panneau.getByText(/déplacé/).first().waitFor();await remote.screenshot({path:join(preuves,'apres.png')})
    await appel('retirer_composant',{surfaceId:'home',id:'action_0'});assert.ok((await appel('lire_commentaires_partages')).every(n=>n.etat==='introuvable'))
    await appel('annuler',{surfaceId:'home'});const retour=await appel('lire_commentaires_partages');assert.ok(retour.every(n=>n.etat==='à vérifier'))
    const version=(await appel('lire_contexte',{surfaceId:'home'})).version;await appel('rattacher_commentaire_partage',{id:retour[0].id,page:'home',composant:'action_0',version});await appel('traiter_commentaire_partage',{id:retour[0].id,traite:true})
    const lecture=await appel('lire_commentaires_partages');assert.equal(lecture[0].cible.page,'home');assert.equal(lecture[0].traite,true);assert.equal(lecture[1].etat,'à vérifier')
    assert.deepEqual(await liens(),initial);assert.equal((await appel('lire_projet')).revision,pages.revision)
    await panneau.getByRole('button',{name:'Actualiser les cibles'}).click();await panneau.locator('article').filter({hasText:'Préciser que le choix est gratuit'}).getByRole('button',{name:'Préparer une retouche dans le chat'}).click();await remote.locator('button[aria-label="Conversation"][aria-pressed="true"]').waitFor();assert.equal((await appel('lire_contexte',{surfaceId:'home'})).selection[0].id,'action_0');await remote.waitForFunction(()=>Array.from(document.querySelectorAll('textarea')).some(e=>e.value.includes('Préciser que le choix est gratuit')));assert.ok((await appel('lire_commentaires_partages')).length===2)
    const selection=await appel('lire_selection');const proposal=await appel('proposer_retouche',{cible:selection.cible,texte:'Choisir une séance gratuite'});await appel('decider_retouche',{proposition:proposal.proposition,decision:'accepter'});assert.equal((await appel('lire_surface',{surfaceId:'home',id:'action_0'})).components[0].libelle,'Choisir une séance gratuite');await appel('annuler_retouche',{proposition:proposal.proposition});assert.deepEqual(await liens(),initial)
    const apres=await appel('lire_commentaires_partages');await remote.close();await arreter();await lancer();assert.deepEqual(await appel('lire_commentaires_partages'),apres);assert.equal((await appel('lire_contexte',{surfaceId:'home'})).remarques.titre,'Annotation locale')
    console.log('Deux navigateurs avec Shape arrêté ; deux notes, aucun doublon ni saisie ; déplacement, suppression, retour de l’identifiant, rattachement, classement, sélection pour le chat et réouverture ; six liens conservés.')
  }
}finally{await chrome?.close();await arreter();statique.kill();await finStatique;await rm(dossier,{recursive:true,force:true})}
