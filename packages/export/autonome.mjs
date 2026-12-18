import {readFile,lstat} from 'node:fs/promises'
import {join,extname} from 'node:path'
import {instantane} from './instantane.mjs'
import {lireImageLocale} from './publier.mjs'
import {cheminImage} from '../mcp/images.mjs'

const mime={'.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'}
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
async function ressourcesLocales(projet,options,publicDir,ressourcesPage){
  const ressources=new Set(projet.pages.flatMap(({surface})=>ressourcesPage(surface)))
  const embarquees={}
  for(const source of ressources){
    const image=cheminImage.exec(source)?.[1]
    if(image){
      const {octets,mime}=await lireImageLocale(image,options.dossierImages)
      embarquees[source]='data:'+mime+';base64,'+octets.toString('base64')
    }else{
      if(!/^\/(?:illustration\.svg|assets\/[\w-]+\.(?:png|jpg|webp|svg))$/.test(source))throw Error('Une image de la maquette n’est pas locale.')
      const chemin=join(publicDir,source)
      if(!(await lstat(chemin)).isFile())throw Error('Ressource de la maquette introuvable.')
      embarquees[source]='data:'+mime[extname(source)]+';base64,'+(await readFile(chemin)).toString('base64')
    }
  }
  return embarquees
}
export function livraisonAutonome(options,{lecteur,publicDir,ressourcesPage}){
  return async({espace,revision})=>{
    if(espace!==(options.projet.espace??'')||revision!==options.projet.revision)throw Error('Le projet a changé. Vérifiez la maquette puis réessayez.')
    const projet=instantane(options)
    const embarquees=await ressourcesLocales(projet,options,publicDir,ressourcesPage)
    const entree=await readFile(join(lecteur,'lecteur.html'),'utf8').catch(()=>{throw Error('Construisez le lecteur autonome avec npm run build.')})
    const script=/<script\b[^>]*\bsrc="(?:\.\/)?(assets\/[\w.-]+\.js)"[^>]*><\/script>/.exec(entree)
    const style=/<link\b[^>]*\bhref="(?:\.\/)?(assets\/[\w.-]+\.css)"[^>]*>/.exec(entree)
    if(!script||!style)throw Error('Construction du lecteur autonome incompatible.')
    const js=(await readFile(join(lecteur,script[1]),'utf8')).replace(/<\/script/gi,'<\\/script')
    const css=(await readFile(join(lecteur,style[1]),'utf8')).replace(/<\/style/gi,'<\\/style')
    const csp='default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; connect-src \'none\'; base-uri \'none\''
    return entree.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="'+csp+'">')
      .replace(script[0],()=>`<script id="shape-instantane" type="application/json">${json(projet)}</script><script id="shape-ressources" type="application/json">${json(embarquees)}</script><script type="module">${js}</script>`)
      .replace(style[0],()=>`<style>${css}</style>`)
  }
}
