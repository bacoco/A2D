import {constants, openSync, fstatSync, readFileSync, closeSync, lstatSync, realpathSync, writeFileSync, chmodSync, renameSync, unlinkSync} from 'node:fs'
import {dirname, isAbsolute, resolve, sep} from 'node:path'
import {createHash, randomUUID} from 'node:crypto'
import {createTwoFilesPatch} from 'diff'
import {JSDOM,VirtualConsole} from 'jsdom'
import {z} from 'zod'

const libelle=z.string().trim().min(1).max(160).regex(/^[^<>\p{C}\p{Zl}\p{Zp}]+$/u)
const teinte=z.string().regex(/^#[0-9a-f]{6}$/i)
const schema=z.object({
  id:z.string().uuid(),
  texte:libelle.optional(),
  couleur:teinte.optional(),
  fond:teinte.optional(),
  rayon:z.number().int().min(0).max(64).optional()
}).strict()

export function validerReponse(reponse,id){
  const r=schema.safeParse(reponse)
  if(!r.success||r.data.id!==id||Object.keys(r.data).length===1)
    throw Error('Proposition invalide ou périmée. Vérifier l’identifiant et les champs autorisés.')
  return r.data
}

// Aucune interprétation de code ou de chemin fourni par la page ou par l’agent.
export function lire(chemin,maximum=1024*1024){
  const fd=openSync(chemin,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try{
    const stat=fstatSync(fd)
    if(!stat.isFile()||stat.nlink!==1||stat.size>maximum)throw Error('Fichier lié, trop volumineux ou non ordinaire.')
    const octets=readFileSync(fd)
    const texte=octets.toString('utf8')
    if(!Buffer.from(texte).equals(octets))throw Error('Fichier UTF-8 requis.')
    return {texte,mode:stat.mode&0o777,revision:createHash('sha256').update(octets).digest('hex')}
  }finally{closeSync(fd)}
}

export function lireProjet(projet,fichier){
  if(!projet||!fichier||isAbsolute(fichier)||fichier.split(/[\\/]/).some(s=>!s||s.startsWith('.'))||!fichier.endsWith('.html'))
    throw Error('Choisir un fichier .html relatif au projet, hors des dossiers cachés.')
  const racine=realpathSync(projet)
  const chemin=resolve(racine,fichier)
  if(!chemin.startsWith(racine+sep)||realpathSync(chemin)!==chemin||lstatSync(chemin).isSymbolicLink())
    throw Error('Les liens et sorties du projet sont interdits.')
  return {...lire(chemin),projet:racine,fichier,chemin}
}

export function verifierVersion(version){
  const v=lireProjet(version.projet,version.fichier)
  if(v.revision!==version.revision||v.mode!==version.mode||v.chemin!==version.chemin)
    throw Error('La source a changé. Relancer la sélection et recalculer la proposition.')
}

// Le même contrôle protège l’application et le retour arrière.
export function remplacer(version,texte){
  verifierVersion(version)
  const temporaire=resolve(dirname(version.chemin),'.shape-'+randomUUID()+'.tmp')
  writeFileSync(temporaire,texte,{flag:'wx',mode:0o600})
  try{
    chmodSync(temporaire,version.mode)
    verifierVersion(version)
    renameSync(temporaire,version.chemin)
  }finally{
    try{unlinkSync(temporaire)}catch(e){if(e.code!=='ENOENT')throw e}
  }
  return {...version,texte,revision:createHash('sha256').update(texte).digest('hex')}
}

export function reference(maquette,cible){
  if(!maquette&&!cible)return null
  const [page,id,...suite]=(cible||'').split('/')
  if(!maquette||!page||!id||suite.length)throw Error('Préciser --maquette et --cible page/élément.')
  const doc=JSON.parse(lire(maquette,4*1024*1024).texte)
  const sauvegarde=doc.format===1&&doc.historique?.journal
  const pages=sauvegarde?sauvegarde.map(([id,journal])=>({id,composants:journal.at(-1)?.etat?.components})):doc.pages
  const choix=(pages||[]).filter(p=>p.id===page).flatMap(p=>(p.composants||[]).filter(c=>c.id===id))
  const liens=((sauvegarde?doc.projet?.liens:doc.liens)||[]).filter(l=>l.source===page&&l.element===id)
  const texte=choix[0]?.libelle??choix[0]?.texte
  if(choix.length!==1||liens.length>1||!libelle.safeParse(texte).success)
    throw Error('Cible absente, ambiguë ou sans texte simple dans la maquette.')
  const action=choix[0].action?.event?.name
  const destination=liens[0]?.destination
  const identifiant=z.string().regex(/^[\w@-]{1,80}$/)
  return {texte,...(identifiant.safeParse(action).success&&{action}),...(identifiant.safeParse(destination).success&&{destination})}
}

const normaliser=s=>s.replace(/\s+/g,' ').trim()
export function retrouver(html,element){
  const dom=new JSDOM(html,{includeNodeLocations:true,virtualConsole:new VirtualConsole()})
  try{
    const d=dom.window.document
    const {repere,balise,texte}=element
    if(!repere){
      const n=[...d.querySelectorAll(balise)].filter(e=>normaliser(e.textContent)===texte).length
      throw Error(n>1?'Source ambiguë. Plusieurs éléments ont le même texte.':'Repère data-shape-id absent. Lecture seule.')
    }
    if(!/^[a-zA-Z0-9_-]{1,64}$/.test(repere))throw Error('Repère invalide.')
    const candidats=d.querySelectorAll('[data-shape-id="'+repere+'"]')
    if(!candidats.length)throw Error('Source introuvable dans le fichier choisi.')
    if(candidats.length!==1)throw Error('Source ambiguë. Repère présent plusieurs fois.')
    const e=candidats[0]
    const composant=e.closest('[data-component]')?.getAttribute('data-component')
    if(e.closest('[data-shape-partage]')||composant&&[...d.querySelectorAll('[data-component]')].filter(n=>n.getAttribute('data-component')===composant).length>1)
      throw Error('Composant partagé. Isoler l’instance avant de la modifier.')
    if(e.localName!==balise||!/^(button|a|h[1-6]|p|span|label)$/.test(balise)
      ||e.namespaceURI!=='http://www.w3.org/1999/xhtml'||e.childNodes.length!==1||e.firstChild.nodeType!==3
      ||normaliser(e.textContent)!==texte||!libelle.safeParse(texte).success)
      throw Error('Seul un élément HTML au texte littéral identique est modifiable.')
    const source=dom.nodeLocation(e)
    const contenu=dom.nodeLocation(e.firstChild)
    if(!source?.startTag||!source.endTag||!contenu||contenu.startOffset!==source.startTag.endOffset||contenu.endOffset!==source.endTag.startOffset)
      throw Error('Impossible de délimiter précisément le texte source.')
    return {source,contenu}
  }finally{dom.window.close()}
}

export function proposer(html,element,reponse,id,fichier='index.html'){
  const {texte,couleur,fond,rayon}=validerReponse(reponse,id)
  const {source,contenu}=retrouver(html,element)
  let copie=html
  if(texte!==undefined&&texte!==element.texte){
    const brut=html.slice(contenu.startOffset,contenu.endOffset)
    const remplacement=brut.replace(/\S[\s\S]*\S|\S/,()=>texte.replaceAll('&','&amp;'))
    copie=html.slice(0,contenu.startOffset)+remplacement+html.slice(contenu.endOffset)
  }
  const styles=[]
  if(couleur)styles.push('color: '+couleur)
  if(fond)styles.push('background-color: '+fond)
  if(rayon!==undefined)styles.push('border-radius: '+rayon+'px')
  if(styles.length){
    const attr=source.attrs.style
    const css=styles.join('; ')+';'
    const position=attr?attr.endOffset-1:source.startTag.endOffset-1
    if(attr&&!/^style\s*=\s*(?:"[^"]*"|'[^']*')$/i.test(html.slice(attr.startOffset,attr.endOffset)))
      throw Error('Attribut style non délimité par des guillemets.')
    const ajout=attr?'; '+css:' style="'+css+'"'
    copie=copie.slice(0,position)+ajout+copie.slice(position)
  }
  if(copie===html)throw Error('Aucun changement proposé.')
  retrouver(copie,{...element,texte:texte??element.texte})
  const nom=fichier.replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'�')
  const diff=createTwoFilesPatch('a/'+nom,'b/'+nom,html,copie)
  return {copie,diff,ligne:source.startLine}
}
