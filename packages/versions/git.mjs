import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,lstatSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {devNull,tmpdir} from 'node:os'
import {exige} from '../bornes.mjs'
import {collection,ecrire,identiques,verifierNom} from './dossiers.mjs'

// Les variables d’un éventuel hook d’appel ne doivent pas rediriger la lecture vers un autre dépôt.
function git(cwd,args,{comparaison=false,initial=false}={}){
  const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,GIT_CONFIG_GLOBAL:devNull,
    GIT_CONFIG_NOSYSTEM:'1',GIT_ALLOW_PROTOCOL:'',GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0'}
  if(comparaison)env.GIT_CEILING_DIRECTORIES=dirname(cwd)
  const r=spawnSync('git',['--no-pager','--no-optional-locks','--no-replace-objects','--literal-pathspecs',
    '-c','core.fsmonitor=false','-c','core.hooksPath='+devNull,...args],{cwd,env,maxBuffer:8*1024*1024,timeout:30000})
  if(initial&&r.status===1)return
  exige(!r.error&&(r.status===0||comparaison&&r.status===1),'Lecture Git impossible. Vérifiez le dépôt local et la révision.')
  return r.stdout
}
function lignes(octets){return octets.toString().split('\0').filter(Boolean)}

// Une cible absente sur disque peut être une suppression en cours, y compris dans l’index.
export function verifierAbsence(dossier){
  const racine=dirname(dossier),nom=basename(dossier)
  let parent=racine
  while(!lstatSync(join(parent,'.git'),{throwIfNoEntry:false})){
    if(parent===dirname(parent))return
    parent=dirname(parent)
  }
  const index=git(racine,['ls-files','-z','--',nom])
  const head=git(racine,['rev-parse','--quiet','--verify','HEAD'],{initial:true})
  exige(!index.length&&(!head||!git(racine,['ls-tree','-z','HEAD','--',nom]).length),
    'Une suppression est en cours à cet emplacement dans Git.')
}

export function historique(dossier){
  return git(dirname(dossier),['log','--no-show-signature','--format=%H %s','--',basename(dossier)]).toString().replace(/[\x00-\x09\x0b-\x1f\x7f]/g,'')
}

// Lire les objets bruts, hors de l’index. On peut restaurer même si les fichiers ont été modifiés ou supprimés.
export function version(dossier,revision='HEAD',verification=false){
  const racine=dirname(dossier),nom=basename(dossier)
  exige(/^(HEAD|[a-f0-9]{40}|[a-f0-9]{64})$/.test(revision),'Indiquez HEAD ou l’empreinte complète du commit.')
  const sha=git(racine,['rev-parse','--verify',revision+'^{commit}']).toString().trim()
  exige(revision==='HEAD'||sha===revision,'Révision ambiguë.')
  const {fichiers,ajouter}=collection()
  const index=[]
  for(const ligne of lignes(git(racine,['ls-tree','-rz',sha,'--',nom]))){
    const resultat=/^100644 blob ([a-f0-9]+)\t(.+)$/s.exec(ligne)
    exige(resultat&&resultat[2].startsWith(nom+'/'),'Entrée Git étrangère ou non ordinaire.')
    const [,id,chemin]=resultat,cle=chemin.slice(nom.length+1)
    verifierNom(cle)
    ajouter(cle,git(racine,['cat-file','blob',id]))
    index.push('100644 '+id+' 0\t'+chemin)
  }
  exige(fichiers.has('shape.json'),'Pas de maquette à cette révision.')
  if(verification){
    const suivis=lignes(git(racine,['ls-files','--stage','-z','--',nom]))
    exige(suivis.length===index.length&&suivis.every((ligne,i)=>ligne===index[i]),'Index Git modifié. Export refusé.')
    exige(identiques(fichiers,verification),'Fichiers modifiés ou non suivis. Export refusé.')
  }
  return fichiers
}

// Ne pas faire appliquer les filtres locaux du dépôt aux fichiers de la maquette.
export function diff(avant,apres){
  const dossier=mkdtempSync(join(tmpdir(),'shape-diff-'))
  try{
    ecrire(join(dossier,'avant'),avant)
    ecrire(join(dossier,'apres'),apres)
    return git(dossier,['diff','--no-index','--no-ext-diff','--no-textconv','--no-color','--no-prefix','--','avant','apres'],{comparaison:true}).toString()
  }finally{rmSync(dossier,{recursive:true,force:true})}
}
