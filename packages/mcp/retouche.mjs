import {randomUUID,createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {z} from 'zod'
import {borner} from '../bornes.mjs'

const identifiant=z.string().uuid()
const ajout={
  cible:identifiant,
  texte:z.string().trim().min(1).max(120).regex(/^[^<>\r\n]+$/).optional(),
  rayon:z.number().int().min(0).max(48).optional()
}
const invalide=()=>Error('La cible a changé. Sélectionnez à nouveau le bouton.')
const somme=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const cle=c=>c.page+'/'+c.id
const actif=o=>o.navigation?.active??o.coeur.surfaces()[0]
const lire=(o,c)=>o.coeur.lire(c.page).components.find(v=>v.id===c.id)
const destination=(o,c)=>o.projet.liens.find(l=>l.source===c.page&&l.element===c.id)?.destination
const style=(o,c)=>o.theme.styles[cle(c)]
const duree=10*60*1000
function modifierTheme(theme,c,variables){
  const styles={...theme.styles}
  if(variables)styles[cle(c)]=variables
  else delete styles[cle(c)]
  const t={...theme,styles,revision:theme.revision+1}
  borner(t)
  return t
}

export function retouches(o){
  const lectures=new Map()
  let attente,occupation=false
  const empreinte=c=>somme([o.projet.espace,o.projet.revision,o.revisionNavigation,actif(o),o.theme,
    o.coeur.versions(c.page).at(-1)?.numero,o.lireContexte(c.page).revision,lire(o,c),destination(o,c)])
  function verifier(c){
    if(!c||Date.now()>c.expire||c.page!==actif(o)||c.empreinte!==empreinte(c))throw invalide()
  }
  async function selection(){
    const page=actif(o)
    if(!page)throw invalide()
    const {selection,version}=o.lireContexte(page)
    if(selection.length!==1||selection[0].chemin&&!selection[0].chemin.startsWith('dom/'))throw Error('Sélectionnez un seul bouton entier.')
    const id=selection[0].id
    const element=lire(o,{page,id})
    const champ=o.champRetouchable(element)
    if(!champ)throw Error('Cette retouche concerne un bouton avec un libellé simple.')
    const c={page,id,champ,version,expire:Date.now()+duree}
    c.empreinte=empreinte(c)
    const cible=randomUUID()
    const capture=await o.rendus.verifier(o.coeur.lire(page),o.theme,id)
    verifier(c)
    if(!capture.cible||capture.cible.texte!==element[champ])throw Error('Le bouton sélectionné n’est pas visible.')
    c.avant=capture.cible
    c.defauts=capture.defauts
    if(lectures.size>=16)lectures.delete(lectures.keys().next().value)
    lectures.set(cible,c)
    return {cible,page,id,version,destination:destination(o,c),avant:c.avant}
  }
  async function preparer(a){
    const c=lectures.get(a.cible)
    verifier(c)
    if(attente&&attente.expire>=Date.now()){
      try{verifier(attente)}catch{attente=undefined}
      if(attente)throw Error('Décidez d’abord de la retouche en attente.')
    }
    const surface=o.coeur.lire(c.page)
    const v=surface.components.find(x=>x.id===c.id)
    const texte=a.texte??v[c.champ]
    const rayon=a.rayon===undefined?undefined:a.rayon+'px'
    if(texte===v[c.champ]&&(!rayon||rayon===c.avant.rayon))throw Error('Aucun changement demandé.')
    const avant=style(o,c)
    let theme=o.theme
    if(rayon){
      const variables={light:{...avant?.light,radius:rayon},dark:{...avant?.dark,radius:rayon}}
      theme=modifierTheme(o.theme,c,variables)
      if(theme.mode==='officiel')theme.mode='personnalise'
    }
    v[c.champ]=texte
    o.coeur.appliquer('valider',{surfaceId:c.page,composants:surface.components,donnees:surface.dataModel})
    const rendu=await o.rendus.verifier(surface,theme,c.id)
    verifier(c)
    const apres=rendu.cible
    if(!apres||apres.texte!==texte||apres.rayon!==(rayon??c.avant.rayon)||rendu.defauts.some(e=>!c.defauts.includes(e)))
      throw Error('Le navigateur ne confirme pas la retouche. La page est conservée.')
    const proposition=randomUUID()
    attente={...c,proposition,apres,theme,texte}
    lectures.delete(a.cible)
    return detail({proposition})
  }
  async function mesurer(fn){
    if(occupation)throw Error('Vérification en cours. Réessayez ensuite.')
    occupation=true
    try{return await fn()}finally{occupation=false}
  }
  function detail({proposition}){
    if(!attente||attente.proposition!==proposition)throw invalide()
    verifier(attente)
    const {avant,apres,page,id,theme}=attente
    return {proposition,page,id,avant,apres,destination:destination(o,attente),personnalise:theme.mode!==o.theme.mode}
  }
  function apercu({proposition,surfaceId,id}){
    const d=detail({proposition})
    if(d.page!==surfaceId||d.id!==id)throw invalide()
    const surface=o.coeur.lire(surfaceId)
    surface.components.find(v=>v.id===id)[attente.champ]=attente.texte
    return {surface,theme:attente.theme}
  }
  function etat(){
    if(attente&&attente.expire<Date.now())attente=undefined
    if(attente&&attente.page===actif(o))return {proposition:attente.proposition}
    const d=o.projet.retouche
    if(d&&d.page===actif(o))return {annulation:d.proposition,id:d.id}
  }
  function decider({proposition,decision}){
    const c=attente
    if(!c||proposition!==c.proposition)throw invalide()
    if(decision==='rejeter'){attente=undefined;return {rejetee:true}}
    verifier(c)
    const {page,id,champ,theme,texte}=c
    const ancien=lire(o,c)[champ]
    const retour={proposition,page,id,champ,ancien,mode:o.theme.mode,style:style(o,c),destination:destination(o,c)}
    if(texte!==ancien)o.coeur.appliquer('retoucher',{surfaceId:page,id,proprietes:{[champ]:texte}})
    o.theme=theme
    o.projet={...o.projet,retouche:{...retour,element:lire(o,c),applique:style(o,c),revisionTheme:theme.revision}}
    return {appliquee:true}
  }
  function annuler({proposition}){
    const c=o.projet.retouche
    if(!c||proposition!==c.proposition||actif(o)!==c.page||!isDeepStrictEqual(lire(o,c),c.element)||
       !isDeepStrictEqual(style(o,c),c.applique)||destination(o,c)!==c.destination)throw invalide()
    if(c.ancien!==c.element[c.champ])o.coeur.appliquer('retoucher',{surfaceId:c.page,id:c.id,proprietes:{[c.champ]:c.ancien}})
    if(!isDeepStrictEqual(c.style,c.applique)){
      const theme=modifierTheme(o.theme,c,c.style)
      if(c.revisionTheme===o.theme.revision)theme.mode=c.mode
      o.theme=theme
    }
    const {retouche,...projet}=o.projet
    o.projet=projet
    return {annulee:true}
  }
  function enregistrer(outil,local){
    outil('lire_selection',{},'Lire le bouton sélectionné, sa cible temporaire, son texte, son rayon mesuré et sa capture PNG.',()=>mesurer(selection))
    outil('proposer_retouche',z.object(ajout).strict(),'Prévisualiser ensemble le texte et le rayon en pixels du bouton de lire_selection. Rien n’est appliqué.',a=>mesurer(()=>preparer(a)))
    outil('lire_retouche',{proposition:identifiant},'Lire les deux rendus de la retouche en attente.',detail)
    if(!local)return
    outil('decider_retouche',{proposition:identifiant,decision:z.enum(['accepter','rejeter'])},'Décision de la télécommande.',decider,true)
    outil('annuler_retouche',{proposition:identifiant},'Annuler uniquement la dernière retouche de cette cible.',annuler,true)
  }
  return {enregistrer,etat,apercu,terminee:()=>{attente=undefined}}
}
