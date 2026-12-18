import {z} from 'zod'
import {isDeepStrictEqual} from 'node:util'
import {ancrage,origineHistorique} from '../export/ancrage.mjs'

const cle=z.string().min(1).max(120),idComposant=z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/)
const ancre=z.object({page:idComposant,composant:idComposant,version:z.number().int().positive(),origine:cle,nom:z.string().max(160),type:cle,empreinte:z.string().regex(/^[a-f0-9]{64}$/),position:z.object({parent:idComposant.nullable(),rang:z.number().int().nonnegative()}).strict()}).strict()
const note=z.object({id:cle,texte:z.string().trim().min(1).max(2000),ancre}).strict()
const retour={format:z.literal('shape-commentaires/v1'),projetId:cle,instantane:cle,revisionProjet:z.number().int().nonnegative(),notes:z.array(note).min(1).max(100)}

export function etatAncre(o,a){
  const versions=new Map(o.coeur.exporter().journal).get(a.page)
  if(!versions?.length)return {etat:'introuvable'}
  const dernier=versions.at(-1),origine=origineHistorique(versions),present=ancrage(dernier.etat,dernier.numero,origine,o.projet.liens,a.composant)
  if(!present)return {etat:'introuvable'}
  if(!origine||origine!==a.origine||present.empreinte!==a.empreinte)return {etat:'à vérifier'}
  const depuis=versions.findIndex(v=>v.numero===a.version)
  if(depuis<0)return {etat:'à vérifier'}
  // Un identifiant supprimé et recréé ne constitue plus une preuve de continuité.
  const historique=versions.slice(depuis)
  if(historique.some(v=>!v.etat.components.some(c=>c.id===a.composant&&c.component===a.type)))return {etat:'à vérifier'}
  const initial=ancrage(historique[0].etat,a.version,a.origine,o.projet.liens,a.composant)
  if(!initial||initial.empreinte!==a.empreinte||!isDeepStrictEqual(initial.position,a.position))return {etat:'à vérifier'}
  // Un déplacement sans changement d'identité est identifiable. Une duplication
  // sauvegarde l'identifiant de la source ; une autre cible n'est jamais substituée.
  return {etat:isDeepStrictEqual(present.position,a.position)?'retrouvé':'déplacé',cible:present}
}
export function commentaires(outil,o){
  const notes=()=>o.projet.commentaires??[]
  const lire=()=>notes().map(n=>({...n,...etatAncre(o,n.rattachement??n.ancre)}))
  const changer=(id,fn)=>{
    const n=notes().find(n=>n.id===id)
    if(!n)throw Error('Commentaire inconnu.')
    const suivant=fn(n)
    o.projet={...o.projet,commentaires:notes().map(x=>x.id===id?suivant:x)}
    return lire()
  }
  outil('lire_commentaires_partages',{},'Consulter les retours du lecteur et leurs ancrages actuels.',lire)
  outil('importer_commentaires_partages',retour,'Importer des commentaires du même projet. Aucune modification de page ni appel au modèle.',a=>{
    if(a.projetId!==o.projet.espace)throw Error('Ce retour appartient à un autre projet.')
    const table=new Map(notes().map(n=>[n.id,n]))
    for(const n of a.notes){
      const source={...n,instantane:a.instantane,revisionProjet:a.revisionProjet}
      const ancien=table.get(n.id)
      if(ancien){
        const {id,texte,ancre,instantane,revisionProjet}=ancien
        if(!isDeepStrictEqual({id,texte,ancre,instantane,revisionProjet},source))throw Error('Commentaire déjà importé avec un contenu différent.')
      }else table.set(n.id,{...source,traite:false})
    }
    if(table.size>500)throw Error('Le projet contient déjà 500 commentaires.')
    o.projet={...o.projet,commentaires:[...table.values()]}
    return lire()
  })
  outil('rattacher_commentaire_partage',{id:cle,page:idComposant,composant:idComposant,version:z.number().int().positive()},'Rattacher manuellement un retour à un composant actuel, en conservant son origine.',a=>{
    const versions=new Map(o.coeur.exporter().journal).get(a.page),version=versions?.at(-1)
    if(!version||version.numero!==a.version)throw Error('La page a changé. Relisez la cible.')
    const cible=ancrage(version.etat,version.numero,origineHistorique(versions),o.projet.liens,a.composant)
    if(!cible?.origine)throw Error('Composant introuvable.')
    return changer(a.id,n=>({...n,rattachement:cible}))
  })
  outil('traiter_commentaire_partage',{id:cle,traite:z.boolean()},'Classer ou rouvrir le commentaire indépendamment de son ancrage.',a=>changer(a.id,n=>({...n,traite:a.traite})))
}
