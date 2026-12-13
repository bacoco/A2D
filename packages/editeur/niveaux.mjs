export const nombre=112

// Mesure quadratique du signal entre −50 et −12 dB, avec une extinction progressive.
export function niveauSonore(echantillons,precedent){
  let somme=0
  for(const x of echantillons)somme+=x*x
  const db=10*Math.log10(somme/echantillons.length)
  const instantane=Math.min(1,Math.max(0,(db+50)/38))**.6
  const niveau=Math.max(instantane,precedent*.85)
  return niveau<.005?0:niveau
}

export function graduation(i,niveau,active){
  const longue=i%8===0,moyenne=i%4===0
  const relief=Math.max(0,Math.sin(.51*i)+Math.cos(.17*i))
  const base=Math.round(.7*(longue?38:moyenne?26:16+8*relief))
  const encre=longue?.95:moyenne?.68:.38
  const force=niveau*(1-.65*i/nombre)
  return {
    hauteur:active?base*(.55+2.45*force):base,
    opacite:active?Math.min(1,encre*.5+force*.8):encre*.45
  }
}
