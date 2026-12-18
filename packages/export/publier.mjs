import {createHash,randomUUID} from 'node:crypto'
import {constants} from 'node:fs'
import {chmod,cp,lstat,mkdir,mkdtemp,open,realpath,rename,rm,writeFile} from 'node:fs/promises'
import {dirname,isAbsolute,join,resolve} from 'node:path'
import {cheminImage} from '../mcp/images.mjs'
import {lireImage,tailleMax} from '../chatbot/piece.mjs'
import {instantane} from './instantane.mjs'

function destination(dossier,adresse){
  if(!dossier||!adresse||!isAbsolute(dossier))throw Error('Configurez le dossier absolu et l’adresse d’hébergement des exports.')
  const url=URL.parse(adresse)
  if(!url||!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)
    throw Error('Configurez une adresse HTTP ou HTTPS d’hébergement, sans paramètres ni identifiants.')
  if(!url.pathname.endsWith('/'))url.pathname+='/'
  return {dossier:resolve(dossier),url}
}

export async function lireImageLocale(nom,dossierImages){
  const fichier=await open(join(dossierImages,nom),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try{
    const info=await fichier.stat()
    if(!info.isFile()||info.size>tailleMax)throw Error('Fichier image invalide.')
    const octets=await fichier.readFile()
    const mime={png:'image/png',jpg:'image/jpeg',webp:'image/webp'}[nom.split('.').at(-1)]
    const empreinte=createHash('sha256').update(octets).digest('hex').slice(0,16)
    if(!nom.startsWith(empreinte+'.')||!lireImage('data:'+mime+';base64,'+octets.toString('base64')))throw Error('Fichier image invalide.')
    return {octets,mime}
  }finally{await fichier.close()}
}

async function copierImage(nom,dossierImages,publication){
  const {octets}=await lireImageLocale(nom,dossierImages)
  await mkdir(join(publication,'images'),{recursive:true})
  await writeFile(join(publication,'images',nom),octets,{flag:'wx'})
}

async function copierRessources(projet,ressourcesPage,dossierImages,publication){
  const ressources=new Set(projet.pages.flatMap(({surface})=>ressourcesPage(surface)))
  for(const source of ressources){
    const image=cheminImage.exec(source)?.[1]
    try{
      if(image)await copierImage(image,dossierImages,publication)
      else if(!/^\/(?:illustration\.svg|assets\/[\w-]+\.(?:png|jpg|webp|svg))$/.test(source)||
        !(await lstat(join(publication,source))).isFile())throw Error('Ressource invalide.')
    }catch{throw Error('Ressource de la maquette introuvable ou invalide. Vérifiez les images de la page.')}
  }
}

export function publication(options,{dossier,adresse,lecteur,ressourcesPage}){
  let cible,erreur,enCours=false
  try{cible=destination(dossier,adresse)}catch(e){erreur=e.message}
  return {
    etat:()=>cible?{destination:cible.url.href}:{erreur},
    async publier({espace,revision}){
      if(!cible)throw Error(erreur)
      if(enCours)throw Error('Un export est déjà en cours. Réessayez ensuite.')
      if(espace!==(options.projet.espace??'')||revision!==options.projet.revision)
        throw Error('Le projet a changé. Vérifiez la maquette puis réessayez.')
      const id='maquette-'+randomUUID()
      const projet=instantane(options,id)
      enCours=true
      let temporaire
      try{
        const racine=await realpath(cible.dossier).catch(()=>undefined)
        if(!racine||!(await lstat(racine)).isDirectory())throw Error('Le dossier d’hébergement est inaccessible.')
        if(!(await lstat(join(lecteur,'lecteur.html')).catch(()=>undefined))?.isFile())
          throw Error('Construisez le lecteur statique avec npm run build.')
        // Préparer à côté du répertoire servi pour ne rendre visible que la publication terminée.
        temporaire=await mkdtemp(join(dirname(racine),'.shape-'))
        const copie=join(temporaire,id)
        await cp(lecteur,copie,{recursive:true,force:false,errorOnExist:true,filter:async f=>{
          const entree=await lstat(f)
          if(!entree.isFile()&&!entree.isDirectory())throw Error('Le lecteur contient une ressource non ordinaire.')
          return true
        }})
        await rename(join(copie,'lecteur.html'),join(copie,'index.html'))
        await copierRessources(projet,ressourcesPage,options.dossierImages,copie)
        await writeFile(join(copie,'maquette.json'),JSON.stringify(projet),{flag:'wx'})
        await chmod(copie,0o755)
        await rename(copie,join(racine,id))
        return {url:new URL(id+'/',cible.url).href}
      }catch(e){
        if(e.code)throw Error('Publication impossible. Vérifiez les droits d’écriture et l’espace du dossier d’hébergement et de son parent.')
        throw e
      }finally{
        enCours=false
        if(temporaire)await rm(temporaire,{recursive:true,force:true}).catch(()=>{})
      }
    }
  }
}
