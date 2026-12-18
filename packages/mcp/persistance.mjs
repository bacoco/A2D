import {rmdirSync,mkdirSync,writeFileSync,readFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'

export function persister(options,dossier,{identifierProjet=false}={}){
  const {coeur}=options
  mkdirSync(dossier,{recursive:true,mode:0o700})
  const chemin=join(dossier,'atelier.json')
  let generation
  function lire(){
    try{return JSON.parse(readFileSync(chemin,'utf8'))}
    catch(e){if(e.code!=='ENOENT')throw e}
  }
  const sauvegarde=lire()
  let identiteAjoutee=false
  if(sauvegarde){
    if(sauvegarde.format!==1)throw Error('Sauvegarde incompatible.')
    coeur.restaurer(sauvegarde.historique)
    options.contextes=new Map(sauvegarde.contextes)
    options.propositions=new Map(sauvegarde.propositions)
    options.projet=sauvegarde.projet
    options.archives=sauvegarde.archives
    options.derniere=sauvegarde.derniere
    options.theme=sauvegarde.theme
    generation=sauvegarde.generation
    if(identifierProjet){
      // Les premiers ateliers n'attribuaient pas d'identifiant au projet créé par valider_plan.
      // La sauvegarde et ses instantanés reçoivent une identité une seule fois.
      const ancien=options.derniere?.avant?.projet
      const archive=ancien&&!ancien.espace&&options.archives?.find(a=>JSON.stringify(a.avant.projet)===JSON.stringify(ancien))
      const identifier=(p,cle)=>{if(p&&!p.espace){p.espace=cle;identiteAjoutee=true}}
      identifier(options.projet,randomUUID())
      for(const a of options.archives??[])identifier(a.avant.projet,a.id)
      identifier(ancien,archive?.avant?.projet?.espace??options.projet?.espace??randomUUID())
    }
  }
  if(identiteAjoutee)enregistrer()
  const mutations=new Set(['publier_intervention','annuler_intervention','importer_commentaires_partages','rattacher_commentaire_partage','traiter_commentaire_partage','appliquer_image_proposee',
    'decider_retouche','annuler_retouche','publier_essai','appliquer_charte','restaurer_charte','modifier_design','modifier_theme','appliquer_gabarit','restaurer_theme','importer_theme','placer_page','valider_plan','historique_plan','reinitialiser_projet','supprimer_page','retablir','creer_surface','remplacer_arbre','composer','modifier_composants','retoucher','deplacer_composant',
    'retirer_composant','modifier_donnees','annuler','enregistrer_contexte','proposer_modifications',
    'appliquer_lot','annuler_lot','appliquer_dictee','appliquer_modifications','rejeter_modifications','annuler_modifications','dupliquer_surface','copier_branche'])
  options.executer=(nom,fn)=>{
    if(!mutations.has(nom))return fn()
    const {projet,theme,navigation,archives,derniere}=options
    const avant=structuredClone([options.contextes,options.propositions])
    try{
      return coeur.transaction(fn,enregistrer)
    }catch(e){
      Object.assign(options,{projet,navigation,archives,derniere})
      options.theme=theme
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
    const etat={generation:suivante,format:1,archives:options.archives,derniere:options.derniere,theme:options.theme,projet:options.projet,historique:coeur.exporter(),
      contextes:[...options.contextes],propositions:[...options.propositions].filter(([,p])=>!p.prise)}
    writeFileSync(temporaire,JSON.stringify(etat),{mode:0o600,flag:'wx',flush:true})
    renameSync(temporaire,chemin)
    generation=suivante
  }
}
