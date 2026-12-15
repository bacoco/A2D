import {z} from 'zod'
import {createHash} from 'node:crypto'
import {mkdirSync,realpathSync,statSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join,isAbsolute,sep} from 'node:path'
import {lireImage,tailleMax} from '../chatbot/piece.mjs'

const extensions={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}
export const cheminImage=/^\/images\/([0-9a-f]{16}\.(?:png|jpg|webp))$/

// Une image ajoutée est servie aussitôt sous /images/, sans reconstruire l'application.
// Le nom est l'empreinte du contenu : la même image n'est stockée qu'une fois et ne change jamais d'adresse.
export function images(outil,options){
  outil('ajouter_image',{chemin:z.string().max(4096)},
    'Enregistrer une image PNG, JPEG ou WebP du projet (5 Mo au plus), donnée par son chemin absolu sur cette machine, '+
    'et renvoyer l’adresse à donner comme source d’image dans un composant.',({chemin})=>{
    // Un chemin plutôt que du base64 : borner plafonne chaque appel d'outil à 256 Kio.
    if(!isAbsolute(chemin))throw Error('Chemin absolu attendu.')
    if(options.originePublique){
      // Un utilisateur du site ne choisit pas de fichiers ailleurs sur le serveur.
      try{
        const racine=realpathSync(options.dossierImages)+sep
        chemin=realpathSync(chemin)
        if(!chemin.startsWith(racine))throw Error()
        const fichier=statSync(chemin)
        if(!fichier.isFile()||fichier.size>tailleMax)throw Error()
      }catch{throw Error('Image du dossier du projet attendue.')}
    }
    const octets=readFileSync(chemin)
    const signature=octets.subarray(0,12).toString('hex')
    const mime=signature.startsWith('89504e47')?'image/png':signature.startsWith('ffd8ff')?'image/jpeg':'image/webp'
    // lireImage vérifie la taille et la signature réelle du format.
    if(octets.length>tailleMax||!lireImage('data:'+mime+';base64,'+octets.toString('base64')))
      throw Error('Image PNG, JPEG ou WebP de 5 Mo au plus attendue.')
    const nom=createHash('sha256').update(octets).digest('hex').slice(0,16)+'.'+extensions[mime]
    mkdirSync(options.dossierImages,{recursive:true,mode:0o700})
    const fichier=join(options.dossierImages,nom)
    if(!existsSync(fichier))writeFileSync(fichier,octets,{mode:0o600})
    return {source:'/images/'+nom,type:mime,octets:octets.length}
  })
}
