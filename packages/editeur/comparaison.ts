import {useSyncExternalStore} from 'react'
import {diffuser} from './canal'
import {canalLocal} from '../adresse'
import {appeler} from '../rendu/direct'
import {esquissePng} from './Calque'

export type Proposition={essais?:number,avis?:{total?:number,maximum?:number,constat:string,ms:number,brief:number|null,charte:number,composition:number,lisibilite:number,coherence:number},lettre:string,axe:string,id?:string,etape:string,resume?:string,erreur?:string,proche?:boolean,lignes?:string[],duree:number}
export type Lot={lot:string,surfaceId:string,nom:string,original:string,version:number,propositions:Proposition[]}
const cle=(page:string)=>canalLocal('shape:variantes:')+':'+page
function suivre(fn:()=>void){
  window.addEventListener('storage',fn)
  window.addEventListener('comparaison',fn)
  return ()=>{window.removeEventListener('storage',fn);window.removeEventListener('comparaison',fn)}
}
export function montrer(page:string,lot:string){
  if(lot)localStorage.setItem(cle(page),lot)
  else localStorage.removeItem(cle(page))
  window.dispatchEvent(new Event('comparaison'))
}
export const lotActif=(page:string)=>localStorage.getItem(cle(page))??''
export function useComparaison(page:string){
  return useSyncExternalStore(suivre,()=>lotActif(page))
}
export function demandeVariantes(message:string){
  return /\b(trois|3)\s+(?:nouvelles?\s+|autres?\s+)?(?:versions?|variantes?|propositions?|maquettes?|directions?|alternatives?)\b/i.test(message)
}
export async function comparer(surfaceId:string,demande:string,historique:unknown[],references:{numero:number,url:string}[]){
  diffuser({type:'voir-page'})
  const lot=lotActif(surfaceId)
  const lettres=[...demande.matchAll(/(?<![\p{L}\d])([ABCMabcm])(?![\p{L}\d’'])/gu)]
    .filter(m=>m[1]!=='a'||/(la|version|variante|proposition)\s+$/i.test(demande.slice(0,m.index))).map(m=>m[1].toUpperCase())
  const args={surfaceId,lot}
  if(lot&&!demandeVariantes(demande)){
    if(/^(ferme|quitte|annule|retour|reviens|garde l.original)/i.test(demande)){
      montrer(surfaceId,'')
      return 'Comparaison fermée. La page est conservée.'
    }
    const [base,source]=[...new Set(lettres)]
    if(base&&source){
      await appeler('combiner_variantes',{...args,base,source,demande},'/llm')
      return 'Je combine '+base+' et '+source+'. La proposition apparaîtra à côté des trois versions.'
    }
    if(base&&base!=='M'&&/relance|refais|régénère|regenere|recommence/i.test(demande)){
      await appeler('relancer_variante',{...args,lettre:base,demande},'/llm')
      return 'Nouvelle proposition '+base+' en cours.'
    }
    return 'Cliquez sur « Choisir » pour appliquer une version, ou précisez les deux versions à combiner. Fermez la comparaison pour retoucher la page.'
  }
  const contexte=await appeler('lire_contexte',{surfaceId})
  const dessins=contexte.dessins.filter((d:any)=>d.version===contexte.version&&d.forme!=='Objet'&&d.points.length)
  if(dessins.length){
    if(references.length>=4)throw Error('Conservez au plus trois pièces jointes pour inclure le croquis.')
    references.push({numero:(references.at(-1)?.numero??0)+1,url:'data:image/png;base64,'+await esquissePng(contexte.dessins,contexte.version)})
  }
  const base=lot?lettres.at(-1):undefined
  const r=await appeler('proposer_variantes',{surfaceId,demande,historique,references,...(base?{lot,base}:{})},'/llm')
  montrer(surfaceId,r.lot)
  return 'Les trois variantes apparaîtront au fur et à mesure. Votre page reste intacte jusqu’au choix.'
}
