import {rmdirSync,mkdirSync,writeFileSync,readFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'

export function persister(options,dossier){
  const {coeur}=options
  mkdirSync(dossier,{recursive:true,mode:0o700})
  const chemin=join(dossier,'atelier.json')
  let generation
  function lire(){
    try{return JSON.parse(readFileSync(chemin,'utf8'))}
    catch(e){if(e.code!=='ENOENT')throw e}
  }
  const sauvegarde=lire()
  if(sauvegarde){
    if(sauvegarde.format!==1)throw Error('Sauvegarde incompatible.')
    coeur.restaurer(sauvegarde.historique)
    options.contextes=new Map(sauvegarde.contextes)
    options.propositions=new Map(sauvegarde.propositions)
    generation=sauvegarde.generation
  }
  const mutations=new Set(['creer_surface','composer','modifier_composants','retoucher','deplacer_composant',
    'retirer_composant','modifier_donnees','annuler','enregistrer_contexte','proposer_modifications',
    'appliquer_dictee','appliquer_modifications','rejeter_modifications','annuler_modifications','dupliquer_surface','copier_branche'])
  options.executer=(nom,fn)=>{
    if(!mutations.has(nom))return fn()
    const avant=structuredClone([options.contextes,options.propositions])
    try{
      return coeur.transaction(fn,enregistrer)
    }catch(e){
      for(const [i,table] of [options.contextes,options.propositions].entries()){
        table.clear()
        for(const [k,v] of avant[i])table.set(k,v)
      }
      if(e.code&&!e.erreur)throw Error('Sauvegarde impossible.')
      throw e
    }
  }
  function enregistrer(){
    const verrou=chemin+'.verrou'
    mkdirSync(verrou,{mode:0o700})
    try{ecrire()}finally{rmdirSync(verrou)}
  }
  function ecrire(){
    if(lire()?.generation!==generation)throw Error('Autre instance active.')
    const suivante=randomUUID()
    const temporaire=chemin+'.'+suivante
    const etat={generation:suivante,format:1,historique:coeur.exporter(),
      contextes:[...options.contextes],propositions:[...options.propositions].filter(([,p])=>!p.prise)}
    writeFileSync(temporaire,JSON.stringify(etat),{mode:0o600,flag:'wx',flush:true})
    renameSync(temporaire,chemin)
    generation=suivante
  }
}
