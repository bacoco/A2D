import {z} from 'zod'
import postcss from 'postcss'
import {parse,formatHex} from 'culori'
import palettes from './palettes.json' with {type:'json'}
import {borner} from '../bornes.mjs'

const couleurs=Object.keys(palettes.nature.light).filter(k=>!/^font-|^shadow-|^(radius|spacing|letter-spacing)$/.test(k))
const police=z.string().max(160).regex(/^[\p{L}\d ,'"_-]+$/u).optional()
const teinte=z.string().max(100).trim().refine(v=>/^[\w#.,% ()+-]+$/.test(v)&&parse(v)?.alpha!==0&&!!formatHex(v),'Couleur invalide')
const variables=z.object({
  ...Object.fromEntries(couleurs.map(k=>[k,teinte.optional()])),
  radius:z.string().regex(/^(0|\d{1,2}(\.\d+)?(px|rem))$/).optional(),
  spacing:z.string().regex(/^(\d{1,2}(\.\d+)?|\.\d+)(px|rem)$/).optional(),
  'font-sans':police,'font-serif':police,'font-mono':police,
  'shadow-sm':z.string().max(180).regex(/^[\d. ,px%-]+(?:#[0-9a-f]{6,8}|rgba?\([\d., %/]+\))$/i).optional()
}).strict()
const regles={light:variables.optional(),dark:variables.optional()}
const mode=z.enum(['officiel','personnalise','libre'])
const aspect=z.enum(['light','dark','system'])
const initial={revision:0,mode:'officiel',styles:{}}

export function lireCSS(css){
  const r={light:{},dark:{}}
  try{
    postcss.parse(css).walkRules(rule=>{
      const cible=rule.selector===':root'?r.light:rule.selector==='.dark'?r.dark:null
      if(!cible)return
      for(const d of rule.nodes){
        if(d.type!=='decl'||!d.prop.startsWith('--'))continue
        const k=d.prop.slice(2)
        if(!Object.hasOwn(variables.shape,k))continue
        const v=variables.shape[k].safeParse(d.value)
        if(v.success)cible[k]=v.data
      }
    })
  }catch{throw Error('CSS illisible. Vérifiez les accolades.')}
  if(!Object.keys(r.light).length&&!Object.keys(r.dark).length)throw Error('Aucune variable compatible dans :root ou .dark.')
  return r
}
function cssBloc(selecteur,vars){
  return selecteur+' {\n'+Object.entries(vars).map(([k,v])=>'  --'+k+': '+v+';').join('\n')+'\n}\n'
}
export function exporter(t){
  return Object.entries(t.styles).map(([cle,v])=>{
    const [page,id]=cle.split('/')
    const suite=page==='*'?'':' [data-surface="'+page+'"]'+(id?' [data-noeud="'+id+'"]':'')
    return cssBloc(':root'+suite,v.light)+cssBloc('.dark'+suite,v.dark)
  }).join('\n')
}
export function themes(outil,options,chaine){
  options.theme??=initial
  options.abonnesTheme??=new Set()
  const ref={surfaceId:chaine.optional(),id:chaine.optional(),revision:z.number().int().optional()}
  function modifier(a,reset=false){
    const t=options.theme
    if(a.revision!==undefined&&a.revision!==t.revision)throw Error('Le thème a changé. Relisez la palette.')
    if(a.id&&!a.surfaceId)throw Error('Précisez la page.')
    if(a.surfaceId){
      const s=options.coeur.lire(a.surfaceId)
      if(a.id&&!s.components.some(c=>c.id===a.id))throw Error('Élément absent.')
    }
    const cle=a.surfaceId?a.surfaceId+(a.id?'/'+a.id:''):'*'
    const styles={...t.styles}
    const officiel=a.mode==='officiel'
    if(reset||officiel){
      if(officiel&&(a.surfaceId||a.palette||a.light||a.dark))throw Error('Le thème d’origine est global et sans personnalisation.')
      if(a.complet??!a.surfaceId){
        if(a.surfaceId)throw Error('La restauration complète concerne toutes les pages.')
        const {coeur,restaurerCouleurs}=options
        if(restaurerCouleurs){
          const restaurer=()=>{
            for(const surfaceId of coeur.surfaces()){
              const composants=coeur.lire(surfaceId).components
              if(restaurerCouleurs(composants))coeur.appliquer('remplacer_arbre',{surfaceId,composants})
            }
          }
          if(options.executer)restaurer()
          else coeur.transaction(restaurer,()=>{})
        }
      }
      if(!a.surfaceId)return options.theme={...initial,aspect:a.aspect??t.aspect??'light',revision:t.revision+1}
      delete styles[cle]
    }else if(a.light||a.dark||a.palette){
      const avant=styles[cle]
      const base=a.palette?palettes[a.palette]:avant
      styles[cle]={light:{...base?.light,...a.light},dark:{...base?.dark,...a.dark}}
    }
    const next={styles,revision:t.revision+1,aspect:a.aspect??t.aspect,mode:a.mode??(t.mode==='officiel'&&(a.palette||a.light||a.dark)?'personnalise':t.mode)}
    borner(next)
    options.theme=next
    return next
  }
  outil('lire_theme',{},'Lire le thème global et ses exceptions par écran et élément.',()=>options.theme)
  outil('proposer_palettes',{},'42 palettes tweakcn avec variantes claire et sombre.',()=>palettes)
  outil('modifier_theme',{...ref,...regles,mode:mode.optional(),aspect:aspect.optional(),palette:z.enum(Object.keys(palettes)).optional()},'Modifier les variables du projet, ou préciser surfaceId et éventuellement id pour une exception.',modifier)
  outil('restaurer_theme',{...ref,complet:z.boolean().optional()},'Retirer une exception ou restaurer le thème du projet. Par défaut, sans cible, effacer aussi les couleurs locales. complet=false les conserve.',a=>modifier(a,true))
  outil('importer_theme',{...ref,css:z.string().max(120000)},'Importer les variables globales tweakcn de :root et .dark sur la cible.',a=>modifier({...a,...lireCSS(a.css),mode:'libre'}))
  outil('exporter_theme',{},'Exporter les variables CSS et les exceptions du projet.',()=>({css:exporter(options.theme)}))
}
