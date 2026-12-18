import {readFile,writeFile} from 'node:fs/promises'
import {avecServeur} from './client-mcp.mjs'

const destination=new URL('../../docs/outils-mcp.md',import.meta.url)
const lire=({outils})=>outils
const base=await avecServeur(lire,{seul:true})
const complet=await avecServeur(lire)
const communs=new Set(base.map(o=>o.name))
const complement=complet.filter(o=>!communs.has(o.name))
const code=s=>'`'+s+'`'

function argument([cle,s],requis=[]){
  const type=s.enum?s.enum.join(' / '):s.const!==undefined?String(s.const):s.type
  return code(cle+(requis.includes(cle)?'':'?'))+(type?' ('+type+')':'')
}
function section(titre,outils){
  const lignes=outils.sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(o=>{
    const {properties={},required}=o.inputSchema
    const params=Object.entries(properties).map(c=>argument(c,required)).join(', ')
    const description=o.description.replaceAll('|','\\|').replaceAll('\n',' ')
    return '| '+code(o.name)+' | '+description+' | '+(params||'—')+' |'
  })
  return ['## '+titre+' · '+outils.length,'','| Outil | Fonction | Arguments |','| --- | --- | --- |',...lignes].join('\n')
}

const texte=[
  '# Référence MCP de Shape',
  '[Parcours et exemples](mcp.md) · [Connexion](lancement.md#connect-an-agent)',
  'Le serveur de l’atelier annonce **'+complet.length+' outils**. Le mode sans module IA en annonce **'+base.length+'**. Le point d’interrogation marque un argument facultatif. Pour les objets imbriqués, les contraintes et les valeurs par défaut, consulter le schéma JSON de `tools/list`.',
  'Ce fichier est produit depuis deux serveurs locaux par `node essais/atelier/documenter-mcp.mjs`. Ajouter `--verifier` pour contrôler la copie du dépôt.',
  section('Atelier avec module IA, outils supplémentaires',complement),
  section('Outils communs aux deux modes',base)
].join('\n\n')+'\n'
if(process.argv.includes('--verifier')){
  if(await readFile(destination,'utf8')!==texte)throw Error('Référence MCP obsolète. Relancer node essais/atelier/documenter-mcp.mjs.')
}else await writeFile(destination,texte)
console.log(complet.length+' outils dans l’atelier, '+base.length+' en mode sans module IA.')
