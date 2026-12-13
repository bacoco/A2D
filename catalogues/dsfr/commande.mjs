// Ce contrôle natif se place lui-même à droite. Les demandes composées restent au modèle.
export function commande(components,demande,historique=[]){
  const normaliser=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/[.!?]+$/,'')
  const phrase=normaliser(demande)
  const position=/(?:tout )?en haut a droite(?: de la page)?(?: s.il te plait)?$/
  const suite=position.test(phrase)&&/^(?:(?:rajoute|ajoute|mets|place)(?: le bouton| le|-le))?$/.test(phrase.replace(position,'').trim())
  const precedent=Array.isArray(historique)&&historique.findLast(m=>m?.role==='user')
  const texte=suite&&precedent?normaliser(precedent.content):phrase.replace(position,'').trim()
  if(!/^(?:rajoute|ajoute|cree|mets|je veux|je voudrais) (?:un |le )?(?:bouton|interrupteur|icone) (?:pour le [a-z]+\.\s*(?:changez|changer) le |pour (?:changer|basculer entre) (?:le )?)?(?:mode )?(?:jour(?: et | ou | en |[ /-]+)nuit|nuit(?: et | ou | en |[ /-]+)jour)$/.test(texte))return
  const actuel=components.find(c=>c.component==='ParametresAffichage'&&c.mode==='jourNuit')
  if(!position.test(phrase))return {question:'Où souhaitez-vous placer le bouton jour/nuit ?'}
  return actuel?{operation:'retoucher',id:actuel.id,proprietes:{alignerAvec:''}}:
    {operation:'ajouter_composant',component:'ParametresAffichage',parent:'root',proprietes:{mode:'jourNuit'}}
}
