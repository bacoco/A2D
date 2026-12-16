// « Ajoute un bouton avant le formulaire » est une demande de placement.
export function demandeApercu(texte){
  return /\b(?:bouton|button)\b/i.test(texte)&&/(?:avant (?:de |d[’']|que |application|validation)|aperçu|prévisualis|preview|before (?:apply|sav|chang)|sans (?:l.appliquer|appliquer|modifier)|propose.{0,30}(?:ce bouton|cet arrondi|ce libellé))/i.test(texte)
}
