import {readFileSync} from 'node:fs'

export const styleCatalogue={police:'Marianne',corps:16,titre:40,espace:24,rayon:0,ombre:false}
export function fontesCatalogue(){
  return [['Regular',400],['Medium',600],['Bold',700]].map(([variante,graisse])=>{
    const police=new URL('../../node_modules/@codegouvfr/react-dsfr/dsfr/fonts/Marianne-'+variante+'.woff2',import.meta.url)
    return '@font-face{font-family:"Marianne";font-weight:'+graisse+';src:url(data:font/woff2;base64,'+readFileSync(police,'base64')+')}'
  }).join('')
}
