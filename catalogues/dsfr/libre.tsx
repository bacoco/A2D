import DOMPurify from 'dompurify'
import {createComponentImplementation} from '@a2ui/react'
import {LibreApi} from './contrats'

// Seul le texte mis en forme entre dans la page. Ni feuille externe ni style global.
export const Libre = createComponentImplementation(LibreApi, ({props}) => (
  <aside className="fr-callout">
    <strong>Hors catalogue</strong>
    <div dangerouslySetInnerHTML={{__html: DOMPurify.sanitize(String(props.html??''),{
      ALLOWED_TAGS:['div','span','p','strong','em','ul','li','ol','h2','h3','table','thead','tbody','th','tr','td','br','b','i','small','details','summary','progress','meter','code','pre','mark'],
      ALLOWED_ATTR:['min','max','value'], ALLOW_DATA_ATTR:false, ALLOW_ARIA_ATTR:false
    })}}/>
  </aside>
))
