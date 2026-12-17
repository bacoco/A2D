import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {sep} from 'node:path'
import doc from './catalogues/dsfr/catalogue.json' with {type:'json'}
import {ressourcesPage} from './catalogues/dsfr/ressources.mjs'
import {controle} from './catalogues/dsfr/controle.mjs'
import {gabarits} from './catalogues/dsfr/gabarits/index.mjs'
import {exige} from './packages/bornes.mjs'
import {exporter,reconstruire} from './packages/versions/format.mjs'
import {lireDossier,emplacement,publier,ecrire,identiques} from './packages/versions/dossiers.mjs'
import {historique,version,diff,verifierAbsence} from './packages/versions/git.mjs'

const catalogue={doc,controle,gabarits,ressourcesPage,public:fileURLToPath(new URL('./catalogues/dsfr/public/',import.meta.url))}
const aide=`node versions.mjs exporter ATELIER DOSSIER [--prd docs/besoins.md]
node versions.mjs historique DOSSIER
node versions.mjs diff DOSSIER [COMMIT] [COMMIT]
node versions.mjs restaurer DOSSIER NOUVEL_ATELIER [COMMIT]
Chaque COMMIT est HEAD ou son empreinte complète. Voir docs/versions.md.`

function lancer(args){
  const {values,positionals:[action,source,cible,revision,...suite]}=parseArgs({
    args,options:{prd:{type:'string',multiple:true},help:{type:'boolean'}},allowPositionals:true})
  if(values.help||!action)return aide
  exige(source&&!suite.length&&(!values.prd||action==='exporter'),aide)
  const origine=emplacement(source)
  if(action==='historique'&&!cible)return historique(origine)
  if(action==='diff')return diff(version(origine,cible),revision?version(origine,revision):lireDossier(origine))
  exige(cible&&(action==='restaurer'||action==='exporter'&&!revision),aide)
  const destination=emplacement(cible)
  exige(!(origine+sep).startsWith(destination+sep)&&!(destination+sep).startsWith(origine+sep),
    'Choisissez deux dossiers distincts, sans les imbriquer.')
  if(!existsSync(destination))verifierAbsence(destination)
  if(action==='restaurer'){
    exige(!existsSync(destination),'La destination existe déjà.')
    const fichiers=revision?version(origine,revision):lireDossier(origine)
    publier(destination,d=>reconstruire(fichiers,catalogue,d))
    return 'Atelier restauré dans un nouveau dossier.'
  }
  const fichiers=exporter(origine,catalogue,values.prd)
  const ancien=existsSync(destination)?lireDossier(destination):undefined
  if(ancien){
    if(identiques(ancien,fichiers))return 'Export identique.'
    version(destination,'HEAD',ancien)
    reconstruire(ancien,catalogue)
  }
  publier(destination,d=>ecrire(d,fichiers),ancien)
  return 'Maquette exportée localement. Vérifiez le contenu avant de l’enregistrer dans Git.'
}

export function executer(args){
  try{return lancer(args).trimEnd()}
  catch(e){
    if(e.name==='ZodError')throw Error('Document Shape invalide. Vérifiez les pages, le thème et les références PRD.')
    throw e
  }
}

if(import.meta.main??process.argv[1]===fileURLToPath(import.meta.url)){
  try{console.log(executer(process.argv.slice(2)))}
  catch(e){console.error(e.message);process.exitCode=1}
}
