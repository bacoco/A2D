import {z} from 'zod'

// Les teintes alternatives suivent le thème clair ou sombre du rendu.
const nuances={
  creme:'brown-cafe-creme',beige:'beige-gris-galet',gris:'grey',bleu:'blue-france',
  vert:'green-emeraude',rouge:'red-marianne',rose:'pink-macaron',violet:'purple-glycine',
  jaune:'yellow-tournesol',orange:'orange-terre-battue',menthe:'green-menthe'
}
export const fond=z.enum(['standard',...Object.keys(nuances)]).optional()
/** @param {unknown} nom */
export function teinte(nom){
  if(typeof nom==='string'&&Object.hasOwn(nuances,nom))
    return 'var(--background-alt-'+nuances[/** @type {keyof typeof nuances} */ (nom)]+')'
}

// Seuls les choix de couleur explicites sont concernés. Les variantes sémantiques restent intactes.
export function restaurerCouleurs(composants){
  let changement=false
  for(const c of composants){
    if(c.fond){delete c.fond;changement=true}
    if((c.component==='Titre'||c.component==='Entete')&&c.couleur){delete c.couleur;changement=true}
  }
  return changement
}
