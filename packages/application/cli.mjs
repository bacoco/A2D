import '../env.mjs'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {parseArgs} from 'node:util'
import {createInterface} from 'node:readline/promises'
import {adresseLocale,apercu,navigateur,ouvrir,selection,verifierRendu} from './navigateur.mjs'
import {lire,lireProjet,reference,retrouver,proposer,remplacer,verifierVersion,validerReponse} from './proposition.mjs'

const aide="npm run application -- URL [--selecteur CSS] [--maquette FICHIER --cible page/élément] [--projet DOSSIER --fichier index.html [--agent]]"
// Les chaînes issues de la page ou de sa source peuvent contenir des commandes de terminal.
const visible=texte=>texte.replace(/\r\n/g,'\n').replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\p{Cf}\p{Zl}\p{Zp}]/gu,'�')
const afficher=objet=>visible(JSON.stringify(objet,null,2))

async function consulter(demande,dialogue){
  dialogue.dire('Données proposées à l’agent local\n'+afficher(demande))
  if(await dialogue.question('Créer la demande locale avec ces données ? Écrire « préparer » pour continuer. ')!=='préparer')return null
  const dossier=mkdtempSync(join(tmpdir(),'shape-application-'))
  try{
    writeFileSync(join(dossier,'demande.json'),JSON.stringify(demande,null,2)+'\n',{mode:0o600,flag:'wx'})
    dialogue.dire('Dossier d’échange\n'+dossier)
    if(await dialogue.question('Après avoir reçu reponse.json, écrire « lire » pour vérifier la proposition. ')!=='lire')return null
    const brut=lire(join(dossier,'reponse.json'),16384)
    let reponse
    try{reponse=JSON.parse(brut.texte)}catch{throw Error('Réponse JSON invalide.')}
    return validerReponse(reponse,demande.id)
  }finally{rmSync(dossier,{recursive:true,force:true})}
}

async function verifierPage(vue,version,element,proposition){
  const html=await vue.charger()
  if(html!==version.texte)throw Error('La page rechargée ne correspond pas au fichier.')
  await verifierRendu(vue.page,element,proposition)
  verifierVersion(version)
}

export async function inspecter(browser,options,dialogue){
  const {projet,fichier,agent,maquette,cible,selecteur}=options
  const url=adresseLocale(options.url)
  if(!!projet!==!!fichier||agent&&!projet)throw Error('Indiquer --projet et --fichier ensemble. Une URL seule reste en lecture seule.')
  const version=projet?lireProjet(projet,fichier):null
  const modele=reference(maquette,cible)
  const vue=await ouvrir(browser,url)
  try{
    if(!selecteur)dialogue.dire('Cliquez sur un élément de la page. Échap pour quitter.')
    const element=await selection(vue.page,selecteur)
    const {role,texte,styles}=element
    dialogue.dire('Élément sélectionné (les indications de la page restent à vérifier)\n'+afficher(element))
    if(modele){
      dialogue.dire('Cible de la maquette\n'+afficher(modele))
      dialogue.dire(modele.texte===texte?'Libellé conforme.':'Le libellé diffère de la maquette.')
    }
    let source
    try{source=retrouver(version?.texte??vue.html,element).source}
    catch(e){
      if(agent)throw e
      dialogue.dire('Lecture seule. '+e.message)
      return
    }
    if(!version){dialogue.dire('Lecture seule. Aucun dossier associé.');return}
    if(version.texte!==vue.html)throw Error('Le HTML servi ne correspond pas exactement au fichier choisi. Lecture seule.')
    dialogue.dire('Source unique dans '+afficher(fichier)+', ligne '+source.startLine+'.')
    if(!agent){dialogue.dire('Lecture seule.');return}
    verifierVersion(version)
    const id=randomUUID()
    const reponse=await consulter({id,element:{role,texte,styles},maquette:modele},dialogue)
    if(!reponse)return
    verifierVersion(version)
    const {copie,diff,ligne}=proposer(version.texte,element,reponse,id,fichier)
    dialogue.dire(afficher(fichier)+' · ligne '+ligne+'\n'+visible(diff))
    const comparaison=await apercu(browser,url,vue,copie,element,reponse)
    let accord
    try{
      accord=await dialogue.question('Avant et après dans le navigateur. Écrire « appliquer » pour modifier le fichier. ')
    }finally{await comparaison.close()}
    if(accord!=='appliquer'){dialogue.dire('Proposition refusée. Fichier intact.');return}
    const modifiee=remplacer(version,copie)
    try{
      await verifierPage(vue,modifiee,element,reponse)
    }catch{
      remplacer(modifiee,version.texte)
      throw Error('Contrôle après rechargement en échec. Source initiale restaurée.')
    }
    dialogue.dire('Fichier modifié. Libellé, rôle et styles vérifiés après rechargement.')
    if(await dialogue.question('Écrire « annuler » pour revenir à la version initiale, Entrée pour conserver. ')==='annuler'){
      const restauree=remplacer(modifiee,version.texte)
      await verifierPage(vue,restauree,element)
      dialogue.dire('Source initiale restaurée et vérifiée.')
    }
  }finally{await vue.fermer()}
}

async function lancer(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{
    projet:{type:'string'},fichier:{type:'string'},agent:{type:'boolean'},maquette:{type:'string'},
    cible:{type:'string'},selecteur:{type:'string'},aide:{type:'boolean',short:'h'}
  }})
  if(values.aide){console.log(aide);return}
  if(positionals.length!==1)throw Error(aide)
  if(values.agent&&(!process.stdin.isTTY||!process.stdout.isTTY))throw Error('Terminal interactif requis pour --agent.')
  const browser=await navigateur(!!values.selecteur&&!values.agent)
  const terminal=createInterface({input:process.stdin,output:process.stdout})
  const interruption=new AbortController()
  terminal.on('SIGINT',()=>terminal.close())
  terminal.on('close',()=>interruption.abort())
  try{
    await inspecter(browser,{...values,url:positionals[0]},{dire:console.log,question:texte=>terminal.question(texte,{signal:interruption.signal})})
  }finally{terminal.close();await browser.close()}
}

if(import.meta.main)lancer().catch(e=>{
  // Éviter les traces de pile, chemins absolus, sélecteurs et extraits JSON.
  console.error(e.name==='AbortError'?'Opération interrompue.':e instanceof SyntaxError?'JSON invalide.':e.code?'Fichier ou argument inaccessible ('+e.code+').':
    e.message.includes('\n')?'Échec de la navigation ou de la sélection. Vérifier Chrome, l’URL locale et le sélecteur.':e.message)
  process.exitCode=1
})
