// Ne comparer que les liens internes de cet exemple. Une URL externe n'est pas une page locale.
export function verifierLiens(pages,parcours,attendus){
  const ids=new Set(pages.map(p=>p.id))
  const liens=parcours.filter(l=>l.destination&&!/^(https?:|@retour)/.test(l.destination))
  const triplet=l=>l.source+'/'+l.element+' → '+l.destination
  const valides=new Set(attendus.map(triplet))
  for(const l of liens){
    if(!ids.has(l.destination)||!ids.has(l.source)||!valides.delete(triplet(l)))throw Error('Destination incorrecte '+triplet(l))
  }
  if(valides.size)throw Error('Liens absents '+[...valides].join(', '))
  return liens.length
}
