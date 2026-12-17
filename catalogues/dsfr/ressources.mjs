import {oeuvres} from './page.mjs'

// Les vues du studio chargent leurs images à partir des clés du catalogue.
export function ressourcesPage({components}){
  return components.flatMap(c=>{
    if(c.component==='ContenuMedias')return [c.source]
    if(c.component==='Page'&&c.studio)return Object.keys(oeuvres).map(id=>'/assets/'+id+'.jpg')
    return []
  })
}
