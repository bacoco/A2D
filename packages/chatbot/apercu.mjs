// La commande Prévisualiser est explicite. Pour le texte et la dictée, la
// personne peut aussi désigner le bouton sélectionné par « le » ou « lui ».
export function demandeApercu(texte){
  if(typeof texte!=='string'||texte.length>6000)return false
  const t=texte.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ')
  if(/\b(?:previsualis\w*|preview|en apercu)\b/.test(t))return true
  const montrer=t.search(/\b(?:montre\w*|voir|affiche\w*|donne\w*|voudrais|veux)\b/)
  // « Ajoute un aperçu de texte » décrit le contenu à ajouter.
  if(/(?:^|[.,!?] ?)(?:un |l')?apercu\b/.test(t.trimStart())||/\bapercu (?:seulement|d'abord)\b/.test(t))return true
  if(montrer>=0&&/\b(?:un |l')?apercu\b/.test(t.slice(montrer)))return true
  if(/\b(?:avant (?:de |d'|que je |que j')(?:l'|les? |la )?(?:appliqu|valid|enregistr|publi)|avant (?:application|validation)|before (?:apply|sav|chang))/.test(t))return true
  if(montrer>=0&&/\bavant (?:de |d'|que )/.test(t.slice(montrer)))return true
  if(/\b(?:sans appliquer|n'applique\w* rien|ne modifie\w* rien|ne change\w* rien)\b/.test(t))return true
  // « sans changer les liens » est une contrainte sur une modification ordinaire.
  if(/\bsans (?:rien |l'|les? |la )(?:appliquer|modifier|changer|publier|enregistrer)\b/.test(t))return true
  if(/\b(?:sans (?:modifier|changer)|without (?:applying|saving|changing))(?:[.,!?]|$)/.test(t))return true
  // « Ajoute un bouton avant le formulaire » reste une demande de placement.
  return /\b(?:bouton|button)\b/.test(t)&&/\bpropose.{0,30}(?:ce bouton|cet arrondi|ce libelle)\b/.test(t)
}
