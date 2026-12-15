import {readFileSync,readdirSync,existsSync} from 'node:fs'

// Les gabarits du catalogue : un dossier chacun, avec thème, DESIGN.md, réglages des composants communs (objets A2UI) et feuille de style.
const lire=(cle,f)=>readFileSync(new URL(`./${cle}/${f}`,import.meta.url),'utf8')
export const gabarits=Object.fromEntries(readdirSync(new URL('.',import.meta.url),{withFileTypes:true})
  .filter(d=>d.isDirectory()&&existsSync(new URL(`./${d.name}/gabarit.json`,import.meta.url)))
  .map(d=>[d.name,{...JSON.parse(lire(d.name,'gabarit.json')),theme:JSON.parse(lire(d.name,'theme.json')),design:lire(d.name,'DESIGN.md')}])
  .sort(([,a],[,b])=>a.ordre-b.ordre))
