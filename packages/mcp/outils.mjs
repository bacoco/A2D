import {enregistrement} from './enregistrement.mjs'
import {exportsMcp} from './exports.mjs'
import {commentaires} from './commentaires.mjs'
import {createHash} from 'node:crypto'
import {designGuidance,designSources} from './design.mjs'
import {inspection} from './inspection.mjs'
import {themes} from '../themes/theme.mjs'
import {pages} from './pages.mjs'
import {canevas} from './canevas.mjs'
import {telecommande} from './telecommande.mjs'
import {variantes} from './variantes.mjs'
import {propositions} from './propositions.mjs'
import {voix} from './voix.mjs'
import {partage} from './partage.mjs'
import {images as fichiersImages} from './images.mjs'
import {z} from 'zod'
import {McpServer,ResourceTemplate} from '@modelcontextprotocol/sdk/server/mcp.js'
import {lots} from './lot.mjs'
import {borner} from '../coeur/index.mjs'
import {retirerAccueil} from './historique-projet.mjs'

const chaine=z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/)
const objet=z.record(z.unknown())
const surface={surfaceId:chaine}
const cible={...surface,id:chaine}
const composants=z.array(z.object({id:chaine,component:chaine}).passthrough()).min(1).max(512)
const creation={...surface,composants,donnees:objet.optional()}
const lecture={...surface,id:chaine.optional()}
const schemas={
  creer_surface:[creation,'Créer un écran complet avec root et ses descendants.'],
  valider:[creation,'Vérifier sans publier.'],
  remplacer_arbre:[{...surface,composants,version:z.number().int().positive().optional(),empreinte:z.string().optional(),revisionDesign:z.string().optional()},'Remplacer tout l’écran existant par une page complète avec root, en une version.'],
  modifier_composants:[{...surface,composants,cible:chaine.optional()},'Remplacer des définitions complètes par identifiant.'],
  retoucher:[{...cible,proprietes:objet,cible:chaine.optional()},'Fusionner les seules propriétés fournies.'],
  deplacer_composant:[{...cible,parent:chaine,position:z.number().int().min(0)},'Déplacer à un rang final compté depuis zéro.'],
  retirer_composant:[cible,'Retirer un sous-arbre.'],
  modifier_donnees:[{...surface,donnees:objet},'Remplacer le modèle de données.'],
  annuler:[{...lecture,version:z.number().int().positive().optional()},'Revenir à la version précédente, éventuellement pour un seul identifiant.']
}
const texte=o=>({type:'text',text:JSON.stringify(o)})
const uri=id=>'a2ui://surfaces/'+id
const ressource=(uri,messages)=>({uri,mimeType:'application/a2ui+json',text:JSON.stringify(messages)})
export function serveurMcp(options,local=false){
  const {coeur,doc,exemples,images,capturer,retour}=options
  options.contextes??=new Map()
  const m=new McpServer({name:'shape',version:'0.0.0'},{
    instructions:'Before generating or redesigning pages, call lire_guide_design. Use the requested design system and inspect the rendered result.'
  })
  m.server.registerCapabilities({extensions:{'org.a2ui/ui':{}}})
  function outil(nom,inputSchema,description,fn,interne=false){
    m.registerTool(nom,{inputSchema,description,...(interne?{_meta:{ui:{visibility:['app']}}}:{})},async args=>{
      try{
        borner(args)
        const r=await (options.executer?options.executer(nom,()=>fn(args)):fn(args))
        if(process.env.A2UI_TRACE==='1')console.log('outil',nom,...(r.proposition?[r.proposition,r.version]:[]))
        if(nom==='decider_retouche')options.retouches.terminee()
        if(['appliquer_lot','annuler_lot','decider_retouche','annuler_retouche','appliquer_charte','restaurer_charte','modifier_theme','restaurer_theme','importer_theme','appliquer_gabarit','historique_plan','reinitialiser_projet'].includes(nom))for(const envoyer of options.abonnesTheme)envoyer()
        if(r.content)return r
        if(!r.messages)return {content:[texte(r)]}
        const {messages,...bilan}=r
        return {content:[texte(bilan),{type:'resource',annotations:{audience:['user']},resource:ressource(uri(args.surfaceId),messages)}]}
      }catch(e){
        return {isError:true,content:[texte({erreur:e.erreur??{message:e.message}})]}
      }
    })
  }
  if(options.nouvellePage)themes(outil,options,chaine)
  if(options.nouvellePage){pages(outil,options,chaine);commentaires(outil,options)}
  options.chartes?.enregistrer(outil)
  if(options.rendus?.avecVue)inspection(outil,options,chaine)
  if(!local)exportsMcp(m,outil,options)
  enregistrement(outil,options,local)
  telecommande(outil,options,chaine)
  if(options.nouvellePage)canevas(outil,options,chaine)
  variantes(outil,options,chaine)
  const simuler=propositions(outil,options,chaine)
  lots(outil,options,chaine,simuler)
  voix(outil,options,chaine)
  partage(outil,options,chaine)
  options.retouches?.enregistrer(outil,local)
  if(options.dossierImages)fichiersImages(outil,options)
  for(const [nom,[schema,description]] of Object.entries(schemas))
    outil(nom,schema,description,a=>{
      if(nom==='remplacer_arbre'&&a.revisionDesign)options.chartes?.verifier(a.revisionDesign)
      if(nom==='remplacer_arbre'&&(a.version!==undefined&&a.version!==coeur.versions(a.surfaceId).at(-1)?.numero||
        a.empreinte&&a.empreinte!==createHash('sha256').update(JSON.stringify(coeur.lire(a.surfaceId))).digest('hex')))
        throw Error('La page a changé. Relancez la comparaison avant de choisir.')
      const nouvelle=nom==='creer_surface'&&!coeur.surfaces().includes(a.surfaceId)
      const r=coeur.appliquer(nom,a)
      if(nouvelle)retirerAccueil(options,[a.surfaceId])
      return r
    })
  outil('lire_guide_design',{},'Design guidance for generating or redesigning pages, adapted from Impeccable and Taste.',()=>({
    guidance:designGuidance,sources:designSources
  }))
  outil('lister_composants',{},'Consulter les usages.',()=>Object.entries(doc.components).map(([nom,c])=>({nom,usage:c.description})))
  outil('decrire_composant',{nom:chaine},'Lire les propriétés, contraintes et un exemple.',({nom})=>{
    if(!Object.hasOwn(doc.components,nom))throw Error('Composant inconnu')
    return {contrat:doc.components[nom],exemple:exemples.planche.createSurface.components.find(c=>c.component===nom)}
  })
  outil('lire_surface',lecture,'Lire une surface ou un sous-arbre.',a=>coeur.lire(a.surfaceId,a.id))
  outil('versions',surface,'Consulter les derniers changements.',a=>coeur.versions(a.surfaceId))
  outil('capturer',{...surface,reperes:z.boolean().optional()},'Capturer la surface en PNG.',async a=>{
    coeur.lire(a.surfaceId)
    const {data,correspondance}=await capturer(a)
    return {content:[{type:'image',mimeType:'image/png',data},texte(correspondance)]}
  })
  for(const nom of ['a2ui_action','a2ui_error'])
    outil(nom,{...surface,name:z.string().optional(),sourceComponentId:chaine.optional(),timestamp:z.string().optional(),
      context:objet.optional(),code:z.string().optional(),message:z.string().optional(),path:z.string().optional()},
    'Retour du moteur de rendu.',a=>retour(nom,a),true)
  m.registerResource('catalogue','a2ui://catalogue',{mimeType:'application/json'},async u=>({
    contents:[{uri:u.href,mimeType:'application/json',text:JSON.stringify(doc)}]}))
  for(const [nom,message] of Object.entries(exemples)){
    m.registerResource(nom,'a2ui://exemples/'+nom,{},async u=>({contents:[ressource(u.href,[message])]}))
    m.registerResource('image-'+nom,'a2ui://images/'+nom,{mimeType:'image/png'},async u=>({
      contents:[{uri:u.href,mimeType:'image/png',blob:await images(nom)}]}))
  }
  m.registerResource('surfaces',new ResourceTemplate(uri('{surfaceId}'),{list:async()=>({
    resources:coeur.instantane().map(({createSurface:s})=>({uri:uri(s.surfaceId),name:s.surfaceId}))})}),{},
    async(u,{surfaceId})=>({contents:[ressource(u.href,[{version:'1.0',createSurface:coeur.lire(surfaceId)}])]}))
  return m
}
