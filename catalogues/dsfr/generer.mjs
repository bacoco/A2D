import {documenter} from './correspondances.mjs'
import {writeFileSync} from 'node:fs'
import {catalogueContrats} from './contrats.ts'
import {exemples,DONNEES} from './exemples.mjs'
import {controle} from './controle.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'
const doc=documenter(catalogueContrats().toJson())
const coeur=new Coeur(doc,controle)
for(const [surfaceId,composants] of Object.entries(exemples)){
  coeur.appliquer('valider',{surfaceId,composants,donnees:DONNEES})
}
writeFileSync(new URL('catalogue.json',import.meta.url),JSON.stringify(doc,null,2)+'\n')
