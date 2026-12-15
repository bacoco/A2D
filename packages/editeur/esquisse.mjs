/**
 * Les paroles d'une esquisse, forme par forme. Ce qui est dit depuis l'appui qui commence une forme
 * jusqu'à l'appui qui commence la suivante la décrit ; ce qui est dit avant la première forme va à la première.
 * @param {{numero:number,debut:number}[]} formes dans l'ordre où elles ont été commencées
 * @param {{texte:string,debut:number}[]} segments horodatés sur la même horloge que les formes
 * @returns {string[][]} les phrases de chaque forme, dans l'ordre de formes
 */
export function repartirParoles(formes,segments){
  const paroles=formes.map(()=>/** @type {string[]} */([]))
  for(const s of segments){
    const suivante=formes.findIndex(f=>f.debut>s.debut)
    paroles[suivante<0?formes.length-1:Math.max(0,suivante-1)].push(s.texte.trim())
  }
  return paroles
}
/** Le texte envoyé au modèle : une ligne par forme. */
export function decrireFormes(formes,segments){
  if(!formes.length)return segments.map(s=>s.texte.trim()).join(' ')
  const paroles=repartirParoles(formes,segments)
  return formes.map((f,i)=>'Forme '+f.numero+' : '+(paroles[i].join(' ')||'(rien dit)')).join('\n')
}

/** Ne retirer que les traits de la version affichée lors de la confirmation.
 * @param {string} surfaceId
 * @param {{version:number,revision:number,dessins:{version:number,forme:string}[]}} contexte
 * @param {(nom:string,args:object)=>Promise<any>} appeler
 */
export async function effacerEsquisse(surfaceId,{version,revision,dessins},appeler){
  return appeler('enregistrer_contexte',{surfaceId,version,revision,selection:[],
    dessins:dessins.filter(n=>n.version!==version||n.forme==='Objet')})
}
