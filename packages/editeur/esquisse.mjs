/**
 * Les paroles d'une esquisse, forme par forme. Ce qui est dit depuis l'appui qui commence une forme
 * jusqu'à l'appui qui commence la suivante la décrit ; ce qui est dit avant la première forme va à la première.
 * @param {{numero:number,debut:number}[]} formes dans l'ordre où elles ont été commencées
 * @param {{texte:string,debut:number}[]} segments horodatés sur la même horloge que les formes
 */
export function decrireFormes(formes,segments){
  if(!formes.length)return segments.map(s=>s.texte.trim()).join(' ')
  const paroles=formes.map(()=>/** @type {string[]} */([]))
  for(const s of segments){
    const suivante=formes.findIndex(f=>f.debut>s.debut)
    paroles[suivante<0?formes.length-1:Math.max(0,suivante-1)].push(s.texte.trim())
  }
  return formes.map((f,i)=>'Forme '+f.numero+' : '+(paroles[i].join(' ')||'(rien dit)')).join('\n')
}
