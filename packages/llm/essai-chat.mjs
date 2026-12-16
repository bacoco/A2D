import {isDeepStrictEqual} from 'node:util'
import {Coeur} from '../coeur/index.mjs'
import {retirerAccueil} from '../mcp/historique-projet.mjs'
import {clientLocal} from '../mcp/http.mjs'
import {agent} from './agent.mjs'
import {evaluer} from './controle-visuel.mjs'
import {annotations} from './modele.mjs'

// Les outils du chat travaillent sur une copie. Rejouer les opérations validées préserve
// l'annulation, les changements de données et la propagation des éléments communs.
export async function essaiChat(o,modele,rendus,commande,generer,a){
  const debut=Date.now(),surfaceId=a.surfaceId??'ecran'
  const reference=modele.charte(surfaceId)
  const c=o.coeur,coeur=new Coeur(o.doc,c.controle,c.reorganiser,c.communs)
  const historique=structuredClone(c.exporter())
  coeur.restaurer(historique)
  const versions=()=>c.surfaces().map(id=>[id,c.versions(id).at(-1)?.numero])
  const depart=versions(),existe=c.surfaces().includes(surfaceId)
  const contexte=structuredClone(o.contextes.get(surfaceId))
  const operations=[]
  const appliquer=coeur.appliquer.bind(coeur)
  coeur.appliquer=(nom,args)=>{
    const r=appliquer(nom,args)
    if(nom!=='valider')operations.push([nom,structuredClone(args)])
    return r
  }
  let original
  const local={...o,coeur,executer:undefined,chartes:undefined,retouches:undefined,projet:structuredClone(o.projet),
    theme:structuredClone(o.theme),navigation:structuredClone(o.navigation),contextes:structuredClone(o.contextes),
    propositions:new Map(),prises:new Map(),abonnesTheme:new Set(),capturer:async()=>{
      const r=await rendus.verifier(coeur.lire(surfaceId),local.theme)
      if(!operations.length&&!original)original=r
      return r
    }}
  const client=await clientLocal(local)
  try{
    const discuter=await agent(client,{...modele,charte:()=>reference},commande,generer)
    const r=await discuter(a)
    if(!r.modifie)return r
    reference.verifier()
    const candidat=coeur.lire(surfaceId)
    const rendu=await rendus.verifier(candidat,local.theme)
    const defauts=rendu.defauts.filter(d=>!original?.defauts.includes(d))
    if(defauts.length)throw Error(defauts.join(' '))
    const references=a.references??(a.fichier?[{numero:1,url:a.fichier}]:[])
    const avis=await evaluer(modele,reference,rendu.data,{demande:a.demande,references,original:original?.data,contexte:annotations(contexte)})
    const style=r.bilan.some(b=>b.style)
    function publier(){
      reference.verifier()
      if(!isDeepStrictEqual(versions(),depart)||!isDeepStrictEqual(contexte,o.contextes.get(surfaceId)))
        throw Error('La page ou la sélection a changé. Relancez la demande.')
      for(const [nom,args] of operations)c.appliquer(nom,args)
      if(!isDeepStrictEqual(c.lire(surfaceId),candidat))throw Error('Le rendu vérifié a changé.')
      if(!existe)retirerAccueil(o,[surfaceId])
      if(style)o.theme=local.theme
      if(!existe)o.projet={...o.projet,briefs:{...o.projet.briefs,[surfaceId]:{texte:a.demande,version:r.version}}}
    }
    if(o.executer)o.executer('publier_essai',publier)
    else c.transaction(publier,()=>{})
    if(style)for(const envoyer of o.abonnesTheme)envoyer()
    return {...r,avis,duree:Date.now()-debut}
  }finally{await client.close()}
}
