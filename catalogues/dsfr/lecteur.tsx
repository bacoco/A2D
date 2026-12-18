import {createRoot} from 'react-dom/client'
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa'
import {Lecteur,type ProjetExporte} from '../../packages/export/lecteur'
import {catalogueDsfr} from './catalogue-dsfr'
import {Display} from './suite'
import {ThemeRendu} from './Theme'

const racine=createRoot(document.getElementById('root')!)
racine.render(<p role="status">Ouverture de la maquette…</p>)
const embarquee=document.getElementById('shape-instantane')?.textContent
const lire=async():Promise<ProjetExporte>=>{
  if(embarquee)return JSON.parse(embarquee)
  const rep=await fetch('./maquette.json');if(!rep.ok)throw Error()
  return rep.json()
}
lire().then(projet=>{
  if(projet.format!==1||!projet.pages.length)throw Error()
  startReactDsfr({defaultColorScheme:'light'})
  racine.render(<><Display/><ThemeRendu theme={projet.theme}/><Lecteur projet={projet} catalogue={catalogueDsfr}/></>)
}).catch(()=>racine.render(<p role="alert">Impossible d’ouvrir cette maquette. Vérifiez le lien ou réessayez.</p>))
