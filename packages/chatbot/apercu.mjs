// La commande Prévisualiser est explicite. Pour le texte et la dictée, la
// personne peut aussi désigner le bouton sélectionné par « le » ou « lui ».
export function demandeApercu(texte){
  if(typeof texte!=='string'||texte.length>6000)return false
  // Un libellé cité (« Prévisualiser », par exemple) ne donne pas une instruction au chat.
  const t=texte.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/’/g,"'")
    .replace(/«[^»]*»|“[^”]*”|"[^"]*"|(?:^|\s)'[^']+'(?=$|[\s.,!?])/g,' ')
    .replace(/\s+/g,' ').trim()
  if(/\b(?:previsualis\w*|preview)\b/.test(t))return true
  if(/\ben (?:apercu|previsualisation)\b|\bapercu (?:seulement|d'abord)\b/.test(t))return true
  if(/(?:^|[.,!?;]\s*)(?:un |l')?apercu\b/.test(t))return true
  if(/\bfai(?:s|tes)(?:-moi)? (?:un |l')apercu\b/.test(t))return true
  if(/\b(?:montre\w*|voir|affiche\w*|donne\w*|voudrais|veux|show|see)\b[^.!?;]{0,80}\b(?:apercu|preview)\b/.test(t))return true
  // Un ordre dans la maquette (« avant de valider le formulaire ») ne fixe pas le moment de publication.
  if(/\bavant (?:de |d'|que je |que j')(?:l'|les? |la )(?:appliqu|modifi|valid|enregistr|publi)\w*\b/.test(t))return true
  if(/\bavant (?:de |d'|que je |que j')(?:appliqu|valid|enregistr|publi)\w* (?:les (?:changements|modifications)|la (?:retouche|modification)|l'apercu)\b/.test(t))return true
  if(/\b(?:avant (?:application|validation)|before (?:applying|saving|changing)(?: it| the changes)?)(?=\s*(?:[.,!?;]|$))/.test(t))return true
  if(/\b(?:montre[sz]?[- ]moi|le resultat|le rendu|ce que ca donnerait)\b[^.!?;]*\bavant (?:de |d'|que je |que j')(?:appliqu|valid|confirm|enregistr|publi)\w*(?=\s*(?:[.,!?;]|$))/.test(t))return true
  if(/\b(?:sans appliquer|n'applique\w* rien|ne modifie\w* rien|ne change\w* rien|ne publie\w* rien)\b/.test(t))return true
  // « sans changer les liens » est une contrainte sur une modification ordinaire.
  if(/\bsans (?:rien |l'|les? |la )(?:appliquer|modifier|changer|publier|enregistrer)\b/.test(t))return true
  const sansPage=t.search(/\bsans (?:toucher a|modifier|changer) (?:la page|la maquette|le projet)\b/)
  if(sansPage>0&&/\b(?:renomm|arrondi|modifi|chang|montr)\w*\b|\bvoir\b/.test(t.slice(0,sansPage)))return true
  if(/\b(?:sans (?:modifier|changer)|without (?:applying|saving|changing))(?:[.,!?]|$)/.test(t))return true
  // « Ajoute un bouton avant le formulaire » reste une demande de placement.
  return /\b(?:bouton|button)\b/.test(t)&&/\bpropose.{0,30}(?:ce bouton|cet arrondi|ce libelle)\b/.test(t)
}
