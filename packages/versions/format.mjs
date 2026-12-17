import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {z} from 'zod'
import {exige} from '../bornes.mjs'
import {Coeur} from '../coeur/index.mjs'
import {lireImage} from '../chatbot/piece.mjs'
import {cheminImage} from '../mcp/images.mjs'
import {pages,schemaPlan} from '../mcp/pages.mjs'
import {persister} from '../mcp/persistance.mjs'
import {verifierTheme} from '../themes/theme.mjs'
import {collection,ecrire,lireFichier,verifierFichier} from './dossiers.mjs'

const empreinte=contenu=>createHash('sha256').update(contenu).digest('hex')
const identifiant=z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/)
const plan=schemaPlan(identifiant)
const sha256=z.string().regex(/^[a-f0-9]{64}$/)
const reference=z.string().max(512).refine(v=>v.split('/').every(partie=>/^[\p{L}\d_-][\p{L}\d ._-]*$/u.test(partie)),
  'Référence PRD relative au dépôt attendue.')
const page=z.object({id:identifiant,nom:z.string().min(1).max(120),
  position:z.object({x:z.number().nonnegative(),y:z.number().nonnegative()}).strict().optional()}).strict()
const format=z.object({
  format:z.literal('shape/1'),pages:z.array(page).min(1).max(512),liens:plan.shape.liens.max(4096),
  prd:z.object({references:z.array(reference).max(32),sha256:sha256.optional()}).strict(),
  ressources:z.array(z.object({source:z.string().max(512),sha256}).strict()).max(512)
}).strict()

// Garder l'ordre des pages, des enfants et des données en liste. Trier les clés des objets.
function encoder(objet){
  const tri=(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v
  return Buffer.from(JSON.stringify(objet,tri,2)+'\n')
}
function decoder(fichiers,nom){
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(fichiers.get(nom)))}
  catch{throw Error('Document manquant ou illisible, '+nom)}
}

function ressources(messages,catalogue,lire){
  const sources=new Set(messages.flatMap(m=>catalogue.ressourcesPage(m.createSurface)))
  return [...sources].sort().map(source=>{
    const image=cheminImage.exec(source)?.[1]
    if(image){
      const octets=lire('images/'+image)
      const mime={png:'image/png',jpg:'image/jpeg',webp:'image/webp'}[image.split('.')[1]]
      const sha256=empreinte(octets)
      exige(image.startsWith(sha256.slice(0,16))&&lireImage('data:'+mime+';base64,'+octets.toString('base64')),
        'Image absente ou corrompue.')
      return {source,sha256}
    }
    exige(/^\/(illustration\.svg|assets\/[\w-]+\.(jpg|svg|png|webp))$/.test(source),'Ressource locale non reconnue.')
    return {source,sha256:empreinte(lireFichier(catalogue.public,source.slice(1)))}
  })
}

export function exporter(dossier,catalogue,references){
  const options={coeur:new Coeur(catalogue.doc,catalogue.controle)}
  verifierFichier(dossier,'atelier.json',256*1024*1024)
  persister(options,dossier)
  const {coeur,projet={},theme={mode:'officiel',styles:{}}}=options
  const {fichiers,ajouter}=collection()
  const noms=new Map(projet.noms)
  const messages=coeur.instantane()
  const liste=messages.map(message=>{
    const id=identifiant.parse(message.createSurface.surfaceId)
    ajouter('pages/'+id+'.json',encoder(message))
    return {id,nom:noms.get(id)||id,position:projet.positions?.[id]}
  })
  const prd={references:[...new Set(references??projet.referencePrd?.references??[])].sort(),
    sha256:projet.prd!==undefined?empreinte(projet.prd):projet.referencePrd?.sha256}
  const inventaire=ressources(messages,catalogue,nom=>{
    const octets=lireFichier(dossier,nom)
    ajouter(nom,octets)
    return octets
  })
  ajouter('shape.json',encoder({format:'shape/1',pages:liste,liens:projet.liens??[],prd,ressources:inventaire}))
  const {mode,aspect,styles,gabarit}=theme
  ajouter('theme.json',encoder({mode,aspect,styles,gabarit}))
  // Ne jamais publier un dossier que Shape ne saura pas rouvrir.
  reconstruire(fichiers,catalogue)
  return fichiers
}

export function reconstruire(fichiers,catalogue,dossier){
  const manifeste=format.parse(decoder(fichiers,'shape.json'))
  const theme=verifierTheme(decoder(fichiers,'theme.json'),catalogue.gabarits)
  const attendus=new Set(['shape.json','theme.json'])
  const ids=new Set()
  const messages=manifeste.pages.map(({id})=>{
    exige(!ids.has(id.toLowerCase()),'Identifiants de pages ambigus sur disque.')
    ids.add(id.toLowerCase())
    const nom='pages/'+id+'.json'
    attendus.add(nom)
    return decoder(fichiers,nom)
  })
  // Ne pas recopier les composants partagés d’une page sur l’autre au chargement.
  // Le serveur retrouvera la synchronisation habituelle à l’ouverture.
  const coeur=new Coeur(catalogue.doc,catalogue.controle)
  const options={coeur,contextes:new Map(),propositions:new Map(),theme:{revision:0,...theme}}
  let valider
  pages((nom,schema,description,fn)=>{if(nom==='valider_plan')valider=fn},options,identifiant)
  const args=plan.parse({revision:0,liens:manifeste.liens,pages:manifeste.pages.map(({id,nom},i)=>{
    const surface=messages[i]?.createSurface
    exige(surface?.surfaceId===id&&Array.isArray(surface.components),'Une page A2UI est incohérente.')
    return {id,nom,composants:surface.components,donnees:surface.dataModel}
  })})
  const images=new Map()
  const liste=ressources(messages,catalogue,nom=>{
    exige(fichiers.has(nom),'Image manquante.')
    attendus.add(nom)
    images.set(nom,fichiers.get(nom))
    return fichiers.get(nom)
  })
  exige(isDeepStrictEqual(liste,manifeste.ressources),'Ressources différentes de celles du manifeste.')
  exige(attendus.size===fichiers.size,'Fichiers étrangers au manifeste.')
  const appliquer=()=>{
    valider(args)
    exige(isDeepStrictEqual(coeur.instantane(),messages),'Message A2UI ou catalogue incompatible.')
    options.derniere=undefined
    options.projet.referencePrd=manifeste.prd
    options.projet.positions=Object.fromEntries(manifeste.pages.filter(p=>p.position).map(p=>[p.id,p.position]))
    if(theme.gabarit)options.projet.design=catalogue.gabarits[theme.gabarit].design
  }
  if(!dossier)return appliquer()
  ecrire(dossier,images)
  persister(options,dossier)
  options.executer('valider_plan',appliquer)
}
