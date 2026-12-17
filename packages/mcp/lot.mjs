import {randomUUID,createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {z} from 'zod'
import {borner} from '../bornes.mjs'
import {hex,mesurer} from './mesure-lot.mjs'

const couleur=z.string().trim().min(1).max(100).refine(v=>hex(v)?.length===7,'Couleur opaque attendue.').transform(hex)
const rayon=z.number().int().min(0).max(48)
const champs=['libelle','texte','titre','sousTitre','description','aide','legende','alternative','auteur','badge','texteRecherche']
const modification=z.union([
  z.object({champ:z.enum(champs),valeur:z.string().trim().min(1).max(2000).regex(/^[^<>]+$/)}).strict(),
  z.object({couleur}).strict(),
  z.object({rayon}).strict()
])
const cle=c=>c.surfaceId+'/'+c.id
const conflit=()=>Error('Le projet a changé. Relancez la recherche avant de continuer.')
const identifiant=z.string().uuid()
// Les versions seules peuvent être réutilisées après un retour à un plan ou une réinitialisation.
function empreinte({projet,theme,coeur}){
  const h=createHash('sha256')
  h.update(JSON.stringify([projet.espace,projet.revision,projet.liens,projet.design,theme]))
  for(const id of coeur.surfaces())h.update(JSON.stringify([coeur.versions(id).at(-1).numero,coeur.lire(id)]))
  return h.digest('hex')
}

// La règle de thème la plus proche peut être masquée par le style du composant.
// La recherche de couleur utilise donc le navigateur, jamais cette déclaration.
function regle(theme,s,parents,id,nom,aspect){
  const cles=[]
  for(let i=id;i;i=parents.get(i))cles.push(s.surfaceId+'/'+i)
  for(const source of [...cles,s.surfaceId,'*']){
    const style=theme.styles[source]
    const valeur=(aspect==='dark'?style?.dark[nom]:undefined)??style?.light[nom]
    if(valeur!==undefined)return {nom,source,valeur}
  }
}

function trouver(o,f,aspect){
  const {coeur,projet,theme}=o
  if(f.id&&!f.surfaceId)throw Error('Précisez la page du sous-arbre.')
  const noms=new Map(projet.noms)
  const pages=coeur.surfaces().map(id=>coeur.lire(id))
  const zone=f.surfaceId&&new Set(coeur.lire(f.surfaceId,f.id).components.map(c=>c.id))
  const cibles=[]
  for(const s of pages){
    const {surfaceId}=s
    if(f.surfaceId&&surfaceId!==f.surfaceId)continue
    const parents=new Map(s.components.flatMap(c=>(c.enfants??[]).map(e=>[e,c.id])))
    for(const c of s.components){
      if(zone&&!zone.has(c.id)||f.type&&c.component.toLowerCase()!==f.type.toLowerCase())continue
      if(f.style&&(!Object.hasOwn(c,f.style.propriete)||String(c[f.style.propriete])!==f.style.valeur))continue
      const textes=Object.fromEntries(champs.filter(k=>typeof c[k]==='string').map(k=>[k,c[k]]))
      if(f.texte&&!Object.values(textes).some(t=>t.toLocaleLowerCase('fr').includes(f.texte.toLocaleLowerCase('fr'))))continue
      const variable=regle(theme,s,parents,c.id,f.variable??'primary',aspect)
      if(f.variable&&!variable)continue
      const partages=coeur.communs?.types.includes(c.component)?pages.flatMap(p=>p.components
        .filter(x=>x.component===c.component).map(x=>p.surfaceId+'/'+x.id)):undefined
      const destination=projet.liens.find(l=>l.source===surfaceId&&l.element===c.id)?.destination??c.lien
      cibles.push({surfaceId,page:noms.get(surfaceId)??surfaceId,id:c.id,type:c.component,textes,variable,partages,destination})
    }
  }
  return cibles
}

export function lots(outil,o,chaine,simuler){
  if(!o.nouvellePage)return
  const {coeur}=o
  const dossiers=o.dossiersLots??=new Map()
  function conserver(d){
    if(dossiers.size>=16)dossiers.delete(dossiers.keys().next().value)
    const id=randomUUID()
    dossiers.set(id,{...d,expire:Date.now()+600000})
    return id
  }
  function relire(id,type){
    const d=dossiers.get(id)
    if(!d?.[type]||Date.now()>d.expire||d.empreinte!==empreinte(o))throw conflit()
    return d
  }
  const filtre=z.object({
    texte:z.string().trim().min(1).max(250).optional(),type:chaine.optional(),surfaceId:chaine.optional(),id:chaine.optional(),
    couleur:couleur.optional(),rayon:rayon.optional(),aspect:z.enum(['light','dark']).optional(),
    style:z.object({propriete:chaine,valeur:z.string().max(120)}).strict().optional(),
    variable:z.string().regex(/^[a-z][a-z0-9-]{0,60}$/).optional()
  }).strict()
  outil('rechercher_elements',{filtre},'Filtrer les éléments du projet. id avec surfaceId limite au sous-arbre. style compare une propriété explicite. couleur et rayon mesurent le fond et l’arrondi visibles. variable (ex. primary) cherche une règle déclarée, même héritée.',async({filtre:f})=>{
    const signature=empreinte(o)
    const aspect=f.aspect??(o.theme.aspect==='dark'?'dark':'light')
    let cibles=trouver(o,f,aspect)
    if(cibles.length&&(f.couleur||f.rayon!==undefined)){
      const ids=new Set(cibles.map(c=>c.surfaceId))
      const styles=await mesurer(o,[...ids].map(id=>coeur.lire(id)),o.theme,aspect)
      cibles=cibles.filter(c=>{
        const style=styles.get(cle(c))
        c.style=style
        return style&&(!f.couleur||style.fond===f.couleur)&&(f.rayon===undefined||style.rayon===f.rayon+'px')
      })
    }
    if(signature!==empreinte(o))throw conflit()
    borner(cibles)
    const recherche=conserver({cibles,aspect,empreinte:signature})
    return {recherche,aspect,cibles}
  })
  outil('proposer_lot',{recherche:identifiant,exclure:z.array(z.object({surfaceId:chaine,id:chaine}).strict()).default([]),modification},
    'Préparer un remplacement de champ texte ou une exception de couleur principale ou d’arrondi par élément. Afficher exclusions, liens et partages avant accord. Sans publication.',async a=>{
      const d=relire(a.recherche,'cibles')
      const exclus=new Set(a.exclure.map(cle))
      const {modification:m}=a
      const retenus=d.cibles.filter(c=>!exclus.has(cle(c)))
      if(retenus.length+a.exclure.length!==d.cibles.length)throw Error('Exclusion absente ou répétée.')
      if(!retenus.length)throw Error('Sélectionnez au moins un élément.')
      const ids=new Set(retenus.map(c=>c.surfaceId))
      const pages=[...ids].map(id=>coeur.lire(id))
      const ecarts=[]
      let theme
      if(m.champ){
        const selection=new Set(retenus.map(cle))
        for(const c of retenus){
          if(!Object.hasOwn(c.textes,m.champ))throw Error('Champ absent sur '+cle(c)+'. Excluez cet élément.')
          if(c.partages?.some(k=>!selection.has(k))&&!coeur.communs.propres?.includes(m.champ))
            throw Error('Incluez toutes les copies partagées de '+cle(c)+' ou excluez-les ensemble.')
          ecarts.push({...c,champ:m.champ,avant:c.textes[m.champ],apres:m.valeur})
        }
        for(const page of pages){
          const operations=ecarts.filter(c=>c.surfaceId===page.surfaceId).map(c=>({operation:'retoucher',id:c.id,proprietes:{[m.champ]:m.valeur}}))
          page.components=simuler({initial:page,operations},operations.map((_,i)=>i))
        }
      }else{
        const champ=m.couleur?'primary':'radius'
        const valeur=m.couleur??m.rayon+'px'
        theme={...o.theme,styles:{...o.theme.styles},revision:o.theme.revision+1,mode:o.theme.mode==='officiel'?'personnalise':o.theme.mode}
        for(const c of retenus){
          const style=theme.styles[cle(c)]
          theme.styles[cle(c)]={light:{...style?.light,[champ]:valeur},dark:{...style?.dark,[champ]:valeur}}
        }
        borner(theme)
        const vues=await mesurer(o,pages,o.theme,d.aspect,theme)
        const selection=new Set(retenus.map(cle))
        const propriete=m.couleur?'fond':'rayon'
        for(const {avant,apres} of Object.values(vues)){
          for(const [k,v] of avant)if(!selection.has(k)&&!isDeepStrictEqual(v,apres.get(k)))
            throw Error('Un style changerait aussi sur '+k+'. Affinez la sélection.')
          for(const c of retenus){
            const k=cle(c)
            if(!avant.has(k)||apres.get(k)?.[propriete]!==valeur)
              throw Error('Le rendu de '+k+' ne confirme pas le changement. Excluez cet élément.')
          }
        }
        for(const c of retenus){
          const clair=vues.light.avant.get(cle(c))[propriete],sombre=vues.dark.avant.get(cle(c))[propriete]
          ecarts.push({...c,champ,avant:d.aspect==='dark'?sombre:clair,clair,sombre,apres:valeur})
        }
      }
      relire(a.recherche,'cibles')
      if(ecarts.every(c=>c.clair?c.clair===c.apres&&c.sombre===c.apres:c.avant===c.apres))throw Error('Aucun changement demandé.')
      const exclusions=d.cibles.filter(c=>exclus.has(cle(c)))
      const proposition=conserver({empreinte:d.empreinte,pages:theme?[]:pages,theme,ecarts})
      return {proposition,ecarts,exclusions,personnalise:!!theme&&o.theme.mode==='officiel',aspect:d.aspect}
    })
  const transaction=fn=>o.executer?fn():coeur.transaction(fn,()=>{})
  const decision={proposition:identifiant}
  outil('rejeter_lot',decision,'Écarter une proposition sans publier de changement.',({proposition})=>{
    if(dossiers.get(proposition)?.ecarts)dossiers.delete(proposition)
    return {rejetee:true}
  })
  outil('appliquer_lot',decision,'Après accord, appliquer exactement la proposition entière si le projet est intact.',({proposition})=>transaction(()=>{
    const d=relire(proposition,'ecarts')
    const retour=d.ecarts.map(c=>d.theme?{cle:cle(c),style:o.theme.styles[cle(c)]}:{surfaceId:c.surfaceId,id:c.id,champ:c.champ,avant:c.avant})
    const mode=o.theme.mode
    if(d.theme)o.theme=d.theme
    else coeur.publierLot(d.pages)
    o.projet={...o.projet,lot:{proposition,retour,mode,empreinte:empreinte(o)}}
    return {proposition,appliques:retour.length}
  }))
  outil('lire_lot',{},'Retrouver le dernier lot encore annulable.',()=>{
    const lot=o.projet.lot
    return lot&&lot.empreinte===empreinte(o)?{proposition:lot.proposition,nombre:lot.retour.length}:{}
  })
  outil('annuler_lot',decision,'Annuler en une décision le dernier lot intact, sans effacer un travail plus récent.',({proposition})=>transaction(()=>{
    const {lot,...projet}=o.projet
    if(lot?.proposition!==proposition||lot.empreinte!==empreinte(o))throw conflit()
    if(lot.retour[0].cle){
      const styles={...o.theme.styles}
      for(const {cle,style} of lot.retour)if(style)styles[cle]=style
      else delete styles[cle]
      o.theme={...o.theme,styles,revision:o.theme.revision+1,mode:lot.mode}
    }else{
      const pages=new Map()
      for(const {surfaceId,id,champ,avant} of lot.retour){
        if(!pages.has(surfaceId))pages.set(surfaceId,coeur.lire(surfaceId))
        pages.get(surfaceId).components.find(c=>c.id===id)[champ]=avant
      }
      coeur.publierLot([...pages.values()])
    }
    o.projet=projet
    return {annules:lot.retour.length}
  }))
}
