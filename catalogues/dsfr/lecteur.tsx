import {createRoot} from 'react-dom/client'
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa'
import {Lecteur,type ProjetExporte} from '../../packages/export/lecteur'
import {catalogueDsfr} from './catalogue-dsfr'
import {Display} from './suite'
import {ThemeRendu} from './Theme'

const racine=createRoot(document.getElementById('root')!)
racine.render(<p role="status">Ouverture de la maquette…</p>)
fetch('./maquette.json').then(async rep=>{
  if(!rep.ok)throw Error()
  const projet:ProjetExporte=await rep.json()
  if(projet.format!==1||!projet.pages.length)throw Error()
  startReactDsfr({defaultColorScheme:'light'})
  racine.render(<><Display/><ThemeRendu theme={projet.theme}/><Lecteur projet={projet} catalogue={catalogueDsfr}/></>)
}).catch(()=>racine.render(<p role="alert">Impossible d’ouvrir cette maquette. Vérifiez le lien ou réessayez.</p>))
