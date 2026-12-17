import {lstatSync,readFileSync,readdirSync,writeFileSync,mkdirSync,renameSync,mkdtempSync,rmSync,realpathSync} from 'node:fs'
import {join,dirname,basename,resolve,sep} from 'node:path'
import {exige} from '../bornes.mjs'
import {tailleMax} from '../chatbot/piece.mjs'

// Les noms provenant de Git passent par la même liste fermée que les noms sur disque.
export function verifierNom(nom){
  exige(/^(shape\.json|theme\.json|pages\/[A-Za-z_][A-Za-z0-9_]{0,80}\.json|images\/[0-9a-f]{16}\.(png|jpg|webp))$/.test(nom),
    'Fichier étranger au dossier Shape.')
}
export function emplacement(chemin){
  const cible=resolve(chemin)
  for(let parent=dirname(cible);parent!==dirname(parent);parent=dirname(parent)){
    const alias=process.platform==='darwin'&&['/tmp','/var'].includes(parent)&&realpathSync(parent)==='/private'+parent
    exige(alias||lstatSync(parent).isDirectory(),'Le chemin contient un lien symbolique.')
  }
  const dossier=join(realpathSync(dirname(cible)),basename(cible))
  exige(dirname(dossier)!==dossier&&!dossier.toLowerCase().split(sep).includes('.git'),'Emplacement interdit.')
  const info=lstatSync(dossier,{throwIfNoEntry:false})
  exige(!info||info.isDirectory(),'Dossier ordinaire attendu, sans lien symbolique.')
  return dossier
}
export function verifierFichier(dossier,nom,max=tailleMax){
  const entree=join(dossier,nom)
  exige(lstatSync(dirname(entree)).isDirectory(),'Sous-dossier ordinaire attendu.')
  const info=lstatSync(entree)
  exige(info.isFile()&&info.size<=max,'Fichier trop grand ou non ordinaire.')
  return entree
}
export function lireFichier(dossier,nom){
  return readFileSync(verifierFichier(dossier,nom))
}
export function collection(){
  const fichiers=new Map()
  let taille=0
  return {fichiers,ajouter(nom,contenu){
    verifierNom(nom)
    taille+=contenu.length
    exige(!fichiers.has(nom)&&contenu.length<=tailleMax&&taille<=64*1024*1024&&fichiers.size<1024,
      'Dossier trop grand ou entrée répétée.')
    fichiers.set(nom,contenu)
  }}
}
export function lireDossier(dossier){
  const {fichiers,ajouter}=collection()
  function lire(nom){
    verifierNom(nom)
    const info=lstatSync(join(dossier,nom))
    exige(!info.isFile()||!(info.mode&0o111),'Fichier exécutable inattendu.')
    ajouter(nom,lireFichier(dossier,nom))
  }
  for(const nom of readdirSync(dossier)){
    if(nom==='pages'||nom==='images'){
      const sous=join(dossier,nom)
      exige(lstatSync(sous).isDirectory(),'Sous-dossier ordinaire attendu.')
      const liste=readdirSync(sous)
      exige(liste.length,'Sous-dossier vide inattendu.')
      for(const entree of liste)lire(nom+'/'+entree)
    }else lire(nom)
  }
  return fichiers
}
export function ecrire(dossier,fichiers){
  for(const [nom,contenu] of fichiers){
    verifierNom(nom)
    const chemin=join(dossier,nom)
    mkdirSync(dirname(chemin),{recursive:true,mode:0o700})
    writeFileSync(chemin,contenu,{flag:'wx',mode:0o600})
  }
}
export function identiques(a,b){
  return a.size===b.size&&[...a].every(([nom,v])=>b.get(nom)?.equals(v))
}

// Préparer hors de la cible. Une restauration ne remplace jamais un atelier existant.
// Lors d’un export, seul l’ancien dossier contrôlé et déjà enregistré peut disparaître.
export function publier(dossier,preparer,ancien){
  const travail=mkdtempSync(join(dirname(dossier),'.shape-'))
  const copie=join(travail,'copie'),avant=join(travail,'avant')
  let conserver=false
  try{
    mkdirSync(copie,{mode:0o700})
    preparer(copie)
    if(ancien){
      renameSync(dossier,avant)
      conserver=true
      exige(lstatSync(avant).isDirectory()&&identiques(ancien,lireDossier(avant)),'Le dossier a changé pendant l’export.')
    }
    exige(!lstatSync(dossier,{throwIfNoEntry:false}),'La destination existe déjà.')
    renameSync(copie,dossier)
    conserver=false
  }catch(e){
    if(conserver){
      if(lstatSync(dossier,{throwIfNoEntry:false}))throw Error('Conflit. Ancien dossier conservé dans '+avant)
      renameSync(avant,dossier)
      conserver=false
    }
    throw e
  }finally{
    if(!conserver)rmSync(travail,{recursive:true,force:true})
  }
}
