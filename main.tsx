import {Micro} from './packages/editeur/Micro'
import {createRoot} from 'react-dom/client'
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa'
import {Display} from './catalogues/dsfr/suite'
import {catalogueDsfr} from './catalogues/dsfr/catalogue-dsfr'
import {creerMoteur} from './packages/rendu/moteur'
import {Surfaces} from './packages/rendu/Surfaces'
import {creation, exemples} from './catalogues/dsfr/exemples.mjs'
import {Direct} from './packages/rendu/direct'
import './packages/rendu/reperes.css'
const params=new URLSearchParams(location.search)
const racine=createRoot(document.getElementById('root')!)
import {Editeur} from './packages/editeur/Editeur'
import {Atelier} from './packages/chatbot/Atelier'
import './packages/editeur/bureau.css'
import './packages/editeur/telecommande.css'
if(!params.has('voix'))startReactDsfr({defaultColorScheme:'light'})
if(params.has('duo'))document.title=(params.has('voix')?'Télécommande':'Maquette')+' · A2DSFR'
if(params.has('voix')){
  racine.render(<Micro catalogue={catalogueDsfr}/>)
}else if(params.has('direct')||params.has('capture')){
  racine.render(<><Display/><Direct catalogue={catalogueDsfr} capture={params.get('capture')} reperes={params.has('reperes')}/></>)
}else if(params.has('editeur')||(!params.has('vue')&&document.documentElement.hasAttribute('data-autonome'))){
  racine.render(<><Display/><Editeur catalogue={catalogueDsfr}/></>)
}else if(!params.has('vue')){
  racine.render(<><Display/><Atelier catalogue={catalogueDsfr}/></>)
}else{
const moteur=creerMoteur([catalogueDsfr],m=>console.log(JSON.stringify(m)))
const vue=new URLSearchParams(location.search).get('vue')??'planche'
const nom=Object.hasOwn(exemples,vue)?vue:'planche'
moteur.processMessages(creation(nom,'ecran',catalogueDsfr.id))
racine.render(<><Display/><Surfaces processor={moteur}/></>)
}
