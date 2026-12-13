import {createRoot} from 'react-dom/client'
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa'
import {catalogueDsfr} from './catalogues/dsfr/catalogue-dsfr'
import {creerMoteur} from './packages/rendu/moteur'
import {Surfaces} from './packages/rendu/Surfaces'
import {creation, exemples} from './catalogues/dsfr/exemples.mjs'

startReactDsfr({defaultColorScheme:'light'})
import {Direct} from './packages/rendu/direct'
import './packages/rendu/reperes.css'
const params=new URLSearchParams(location.search)
const racine=createRoot(document.getElementById('root')!)
if(params.has('direct')||params.has('capture')){
  racine.render(<Direct catalogue={catalogueDsfr} capture={params.get('capture')} reperes={params.has('reperes')}/>)
}else{
const moteur=creerMoteur([catalogueDsfr],m=>console.log(JSON.stringify(m)))
const vue=new URLSearchParams(location.search).get('vue')??'planche'
const nom=Object.hasOwn(exemples,vue)?vue:'planche'
moteur.processMessages(creation(nom,'ecran',catalogueDsfr.id))
racine.render(<Surfaces processor={moteur}/>)
}
