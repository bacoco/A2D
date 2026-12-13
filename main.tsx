import {createRoot} from 'react-dom/client'
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa'
import {catalogueDsfr} from './catalogues/dsfr/catalogue-dsfr'
import {creerMoteur} from './packages/rendu/moteur'
import {Surfaces} from './packages/rendu/Surfaces'
import {creation, exemples} from './catalogues/dsfr/exemples.mjs'

startReactDsfr({defaultColorScheme:'light'})
const moteur=creerMoteur([catalogueDsfr],m=>console.log(JSON.stringify(m)))
const vue=new URLSearchParams(location.search).get('vue')??'planche'
const nom=Object.hasOwn(exemples,vue)?vue:'planche'
moteur.processMessages(creation(nom,'ecran',catalogueDsfr.id))
createRoot(document.getElementById('root')!).render(<Surfaces processor={moteur}/>)
