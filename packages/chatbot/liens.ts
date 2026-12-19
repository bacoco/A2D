import {intitule} from '../editeur/langue'
import {diffuser} from '../editeur/canal'
import {relier} from '../editeur/lien'
import type {Plan,Navigation} from '../editeur/projet'
import {appeler} from '../rendu/direct'

const normaliser=(s:string)=>s.replace(/[«»"“”]/g,'').replace(/\s+/g,' ').trim().replace(/’/g,"'").normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
type Cible={id:string,nom?:string,libelle?:string,titre?:string,texte?:string,alternative?:string}
function trouver(liste:Cible[],mot:string,genre:string){
  const candidats=liste.filter(c=>[c.id,c.nom,c.libelle,c.titre,c.texte,c.alternative].some(v=>v&&normaliser(v)===normaliser(mot)))
  if(!candidats.length)throw Error('Je ne trouve pas '+genre+' « '+mot+' ».')
  if(candidats.length>1)throw Error('Plusieurs résultats pour « '+mot+' ». Précisez un identifiant parmi '+candidats.map(c=>c.id).join(', ')+'.')
  return candidats[0]
}

export function commandeLien(message:string){
  const texte=message.trim().replace(/\s+/g,' ').replace(/[.!]$/,'')
  const mode=/^(active|désactive|desactive|ouvre|ferme) (?:le )?mode liens?$/i.exec(texte)
  if(mode)return async()=>{
    const liens=/^(active|ouvre)$/i.test(mode[1])
    diffuser({type:'vignettes',liens})
    return liens?'Mode Liens activé.':'Mode Liens désactivé.'
  }
  const action=/^(relie[r]?|(?:déplace|deplace|redirige|supprime|retire)r? le lien) (?:du |de l[’']|le |l[’'])?(?:bouton|objet|titre|texte|image|élément|element|lien) (.+)$/i.exec(texte)
  if(!action)return
  return async()=>{
    const retirer=/^(supprime|retire)/i.test(action[1])
    const deplacer=/^(d[eé]place|redirige)/i.test(action[1])
    // Garder les prépositions des libellés, notamment « Retour à l’accueil ».
    const demande=action[2].replace(/«[^»]+»|"[^"]+"|“[^”]+”/gu,v=>v.replaceAll(' ','\u00a0'))
    const explicite=/ (?:vers|à) la page /i
    const parties=retirer?[demande]:demande.split(explicite.test(demande)?explicite:/ (?:vers|à) /i)
    if(parties.length!==(retirer?1:2))throw Error('Précisez une seule liaison, par exemple « Relie le bouton Valider de la page Panier à la page Paiement ».')
    const [objet,depart,...reste]=parties[0].split(/ (?:de|sur|dans) la page /i)
    if(reste.length)throw Error('Précisez une seule page de départ.')
    const plan:Plan&Navigation=await appeler('lire_projet',{})
    const source=trouver(plan.pages,depart??plan.active,'la page')
    const cible=retirer?undefined:trouver(plan.pages,parties[1],'la page')
    if(cible?.id===source.id)throw Error('Choisissez une autre page comme destination.')
    const {components}=await appeler('lire_surface',{surfaceId:source.id})
    const c=trouver(components.filter((c:Cible)=>c.id!=='root'),objet,'l’objet')
    const precedent=plan.liens.find(l=>l.source===source.id&&l.element===c.id)
    if(!precedent&&(retirer||deplacer))throw Error('Cet objet n’a pas de lien personnalisé.')
    if(precedent?.destination!==cible?.id)await appeler('valider_plan',relier(plan,source.id,c.id,cible?.id??''))
    diffuser({type:'vignettes',liens:true})
    const nom=c.libelle||c.titre||c.texte||c.alternative||c.id
    return cible?'« '+nom+' » sur « '+source.nom+' » ouvre « '+cible.nom+' ».':intitule('lien supprimé pour','link removed for')+' « '+nom+' » sur « '+source.nom+' ».'
  }
}
