import {livraisonAutonome} from './packages/export/autonome.mjs'
import './packages/env.mjs'
import {gestionChartes} from './packages/charte/service.mjs'
import {cheminBase,originePublique} from './packages/base.mjs'
import {preparation} from './catalogues/dsfr/variantes.mjs'
import {oeuvres} from './catalogues/dsfr/page.mjs'
import {restaurerCouleurs} from './catalogues/dsfr/fonds.mjs'
import {commande as commandeCatalogue} from './catalogues/dsfr/commande.mjs'
import {champRetouchable} from './catalogues/dsfr/retouche.mjs'
import {retouches} from './packages/mcp/retouche.mjs'
import {defautsRendu,rendusTemporaires} from './packages/llm/rendu.mjs'
import {consigneRefonte,preparerRefonte,nouvellePage,navigable,accueil,communs} from './catalogues/dsfr/page.mjs'
import {gabarits} from './catalogues/dsfr/gabarits/index.mjs'
import {commande,environnement} from './navigateur.mjs'
import {profil} from './profil.mjs'
import {persister} from './packages/mcp/persistance.mjs'
import {publication} from './packages/export/publier.mjs'
import {ressourcesPage} from './catalogues/dsfr/ressources.mjs'
import {readFileSync} from 'node:fs'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {Coeur} from './packages/coeur/index.mjs'
import {http,clientLocal} from './packages/mcp/http.mjs'
import doc from './catalogues/dsfr/catalogue.json' with {type:'json'}
import {exemples,creation} from './catalogues/dsfr/exemples.mjs'
import {disposer,reorganiser} from './catalogues/dsfr/disposition.mjs'
import {controle} from './catalogues/dsfr/controle.mjs'

const port=Number(process.env.A2UI_PORT??5187)
const base=cheminBase(process.env.A2UI_BASE_PATH)
const origine='http://127.0.0.1:'+port+base.slice(0,-1)
const coeur=new Coeur(doc,controle,reorganiser,communs)
async function capturer({surfaceId,reperes,essai,cible,controle=false}){
  const dir=await mkdtemp(tmpdir()+'/shape-')
  const fichier=dir+'/surface.png'
  const ab=(...args)=>promisify(execFile)(process.execPath,[commande,'--session',dir.split('/').pop(),...args],{env:environnement(),timeout:15000})
  try{
    await ab('set','viewport','1440','900')
    await ab('open',origine+'/?capture='+surfaceId+(essai?'&essai='+essai:'')+(reperes?'&reperes=1':''))
    // Le catalogue peut envelopper la page (div.page-dsfr) : main est cherché parmi les descendants, pas seulement les enfants.
    await ab('wait','[data-numero] main')
    await ab('eval','Promise.all([document.fonts.ready,...Array.from(document.images,i=>i.decode().catch(()=>{}))]).then(()=>true)')
    const correspondance=JSON.parse((await ab('eval','Object.fromEntries([...document.querySelectorAll("[data-numero]")].map(e=>[e.dataset.numero,e.dataset.noeud]))')).stdout)
    const defauts=controle?JSON.parse((await ab('eval','('+defautsRendu.toString()+')()')).stdout):undefined
    await ab('screenshot','--full',fichier)
    let mesure
    if(cible){
      if(!/^[A-Za-z_][A-Za-z0-9_]{0,80}$/.test(cible))throw Error()
      const selecteur='[data-noeud="'+cible+'"] :is(button,a),button[data-enfant="'+cible+'"]'
      const script='(()=>{const b=document.querySelector('+JSON.stringify(selecteur)+');if(!b||!b.getClientRects().length)return null;return {texte:b.innerText.trim(),rayon:getComputedStyle(b).borderRadius}})()'
      mesure=JSON.parse((await ab('eval',script)).stdout)
      if(mesure){
        await ab('screenshot',selecteur,dir+'/cible.png')
        mesure.png=await readFile(dir+'/cible.png','base64')
      }
    }
    return {data:await readFile(fichier,'base64'),correspondance,defauts,cible:mesure}
  }catch(e){throw Error('Capture impossible, étape '+e.cmd?.split(' ')[3])}
  finally{
    await ab('close').catch(()=>{})
    await rm(dir,{recursive:true,force:true})
  }
}
const options={base,originePublique:originePublique(process.env.A2UI_PUBLIC_ORIGIN),
  gabarits,visuels:oeuvres,template:exemples.suivi,accueil,navigable,restaurerCouleurs,nouvellePage,disposer,coeur,doc,capturer,images:nom=>readFile('essais/produit/'+nom+'.png','base64'),
  exemples:Object.fromEntries(Object.keys(exemples).map(n=>[n,creation(n,n,doc.catalogId)])),
  retour:(type,a)=>({type,recu:true,source:a.sourceComponentId})}
const dossier=process.env.A2UI_DOSSIER??(process.argv.includes('--conserver')?'.atelier/'+port:'')
options.profil=profil(dossier)
// Sans dossier de projet, les images ajoutées vivent le temps de la session.
options.dossierImages=dossier?dossier+'/images':await mkdtemp(tmpdir()+'/shape-images-')
options.exportation=publication(options,{
  dossier:process.env.A2UI_EXPORT_DIR,adresse:process.env.A2UI_EXPORT_URL,lecteur:resolve('dist/lecteur'),ressourcesPage
})
options.exporterAutonome=livraisonAutonome(options,{lecteur:resolve('dist/lecteur-autonome'),publicDir:resolve('catalogues/dsfr/public'),ressourcesPage})
if(dossier)persister(options,dossier,{identifierProjet:true})
const {styleCatalogue,fontesCatalogue}=await import('./catalogues/dsfr/charte.mjs')
Object.assign(options,{styleCatalogue,fontesCatalogue})
options.referencesCatalogue=exemple=>['planche',exemple==='preferences'?'preferences':'dossier'].map(n=>readFileSync('essais/produit/'+n+'.png','base64'))
options.chartes=gestionChartes(options)
options.champRetouchable=champRetouchable
options.rendus=rendusTemporaires(capturer)
options.retouches=retouches(options)
const client=await clientLocal(options)
// Le MCP n'appelle aucun modèle. Le module LLM, absent avec --mcp, est un client du MCP comme un autre.
let moduleLlm
if(!process.argv.includes('--mcp')){
  const [{llm},{configuration,ecoute,dessin}]=await Promise.all([import('./packages/llm/index.mjs'),import('./packages/llm/modele.mjs')])
  moduleLlm=await llm(client,configuration(process.env),{
    atelier:options,chartes:options.chartes,preparation,capturer,consigneRefonte,preparerRefonte,communs,dossierImages:options.originePublique?resolve(options.dossierImages):undefined,commandeCatalogue,
    ecoute:process.env.A2UI_SIMULATION==='1'?undefined:ecoute(process.env),image:process.env.A2UI_SIMULATION==='1'?undefined:dessin(process.env),reglages:dossier?dossier+'/reglages.json':undefined})
}
http(options,client,moduleLlm).listen(port,'127.0.0.1',()=>console.log(origine))
