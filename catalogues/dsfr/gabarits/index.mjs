import {readFileSync} from 'node:fs'
import epure from './epure/gabarit.json' with {type:'json'}
import epureTheme from './epure/theme.json' with {type:'json'}

// Les gabarits du catalogue : thème, DESIGN.md, réglages des composants communs et page d'exemple (objets A2UI).
export const gabarits={
  epure:{...epure,theme:epureTheme,design:readFileSync(new URL('./epure/DESIGN.md',import.meta.url),'utf8')}
}
