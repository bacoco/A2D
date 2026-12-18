import {z} from 'zod'
import postcss from 'postcss'
import {parse,formatHex} from 'culori'
import presets from './palettes.json' with {type:'json'}
import communaute from './communaute.json' with {type:'json'}
import {borner} from '../bornes.mjs'

// Palettes intégrées de tweakcn, puis les plus aimées de sa galerie communautaire.
const palettes={...presets,...Object.fromEntries(Object.entries(communaute).map(([k,{light,dark}])=>[k,{light,dark}]))}
const couleurs=Object.keys(presets.nature.light).filter(k=>!/^font-|^shadow-|^(radius|spacing|letter-spacing)$/.test(k))
const police=z.string().max(160).regex(/^[\p{L}\d ,'"_-]+$/u).optional()
const teinte=z.string().max(100).trim().refine(v=>/^[\w#.,% ()+-]+$/.test(v)&&parse(v)?.alpha!==0&&!!formatHex(v),'Couleur invalide')
const variables=z.object({
  ...Object.fromEntries(couleurs.map(k=>[k,teinte.optional()])),
  'taille-corps':z.string().regex(/^(1[2-9]|2[0-4])px$/).optional(),
  'taille-titre':z.string().regex(/^(2[4-9]|[3-6][0-9]|7[0-2])px$/).optional(),
  radius:z.string().regex(/^(0|\d{1,2}(\.\d+)?(px|rem))$/).optional(),
  spacing:z.string().regex(/^(\d{1,2}(\.\d+)?|\.\d+)(px|rem)$/).optional(),
  'font-sans':police,'font-serif':police,'font-mono':police,
  'shadow-sm':z.string().max(180).regex(/^[\d. ,px%-]+(?:#[0-9a-f]{6,8}|rgba?\([\d., %/]+\))$/i).optional(),
  // Réglages de tweakcn : interlettrage du texte et ombre décrite par ses composantes.
  'letter-spacing':z.string().regex(/^-?(\d?\.\d+|\d)(em|rem)?$/).optional(),
  'shadow-color':teinte.optional(),
  'shadow-opacity':z.string().regex(/^(0|1|0?\.\d+)$/).optional(),
  ...Object.fromEntries(['shadow-blur','shadow-spread','shadow-offset-x','shadow-offset-y'].map(k=>[k,z.string().regex(/^(-?\d{1,2}(\.\d+)?px|0)$/).optional()]))
}).strict()
const regles={light:variables.optional(),dark:variables.optional()}
const mode=z.enum(['officiel','personnalise','libre'])
const aspect=z.enum(['light','dark','system'])
const initial={revision:0,mode:'officiel',styles:{}}

// Les palettes intégrées contiennent aussi quelques valeurs absentes du formulaire
// (par exemple l’interlettrage « normal »). Les accepter uniquement sur la même clé.
const sauvegardees=variables.extend(Object.fromEntries(Object.entries(variables.shape).map(([k,schema])=>
  [k,schema.or(z.string().refine(v=>Object.values(palettes).some(p=>p.light[k]===v||p.dark[k]===v)))])))
export function verifierTheme(theme,gabarits){
  borner(theme)
  const cible=z.string().regex(/^(\*|[A-Za-z_][A-Za-z0-9_]{0,80}(\/[A-Za-z_][A-Za-z0-9_]{0,80})?)$/)
  const style=z.object({light:sauvegardees,dark:sauvegardees,darkIndependant:z.boolean().optional()}).strict()
  return z.object({mode,aspect:aspect.optional(),gabarit:z.enum(Object.keys(gabarits)).optional(),
    styles:z.record(cible,style)}).strict().parse(theme)
}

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
  // Un gabarit (fourni par le catalogue) règle aussi les composants communs et le DESIGN.md ; le quitter les rétablit.
  function regler(g,poser){
    const {coeur}=options
    const faire=()=>{
      for(const [type,props] of Object.entries(g.communs??{}))for(const surfaceId of coeur.surfaces()){
        const c=coeur.lire(surfaceId).components.find(x=>x.component===type)
        if(!c)continue
        const n={...c}
        for(const k of Object.keys(props))delete n[k]
        if(poser)Object.assign(n,props)
        try{coeur.appliquer('modifier_composants',{surfaceId,composants:[n]})}catch{}
      }
    }
    if(options.executer)faire()
    else coeur.transaction(faire,()=>{})
  }
  function quitter(t){
    if(t.charte){
      const v=options.projet.chartes?.find(c=>c.id===t.charte)
      const {design,...reste}=options.projet
      options.projet=reste
      if(v?.avant.mode==='officiel'&&v.avant.design)options.projet={...reste,design:v.avant.design}
    }
    const g=t.gabarit&&options.gabarits?.[t.gabarit]
    if(!g)return
    regler(g,false)
    if(options.projet?.design===g.design){const {design,...reste}=options.projet;options.projet=reste}
  }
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
      if(!a.surfaceId)quitter(t)
      if(!a.surfaceId)return options.theme={...initial,aspect:a.aspect??t.aspect??'light',revision:t.revision+1}
      delete styles[cle]
    }else if(a.light||a.dark||a.palette){
      const avant=styles[cle]
      const base=a.palette?palettes[a.palette]:avant
      styles[cle]={...base,light:{...base?.light,...a.light},dark:{...base?.dark,...a.dark}}
    }
    // Changer de cadre quitte le gabarit ; une palette ou une couleur le garde.
    if(t.charte&&!a.surfaceId&&(a.light||a.dark||a.palette||a.mode))
      throw Error('Modifiez la charte ou annulez son application avant de changer le thème global.')
    if(a.mode&&t.gabarit)quitter(t)
    const next={styles,...(t.charte?{charte:t.charte}:{}),revision:t.revision+1,aspect:a.aspect??t.aspect,mode:a.mode??(t.mode==='officiel'&&(a.palette||a.light||a.dark)?'personnalise':t.mode),
      ...(!a.mode&&t.gabarit?{gabarit:t.gabarit}:{})}
    borner(next)
    options.theme=next
    return next
  }
  outil('lire_theme',{},'Lire le thème global et ses exceptions par écran et élément.',()=>options.theme)
  outil('proposer_palettes',{},'Palettes tweakcn avec variantes claire et sombre : les 42 intégrées, puis les plus aimées de la galerie communautaire.',()=>palettes)
  outil('modifier_theme',{...ref,...regles,mode:mode.optional(),aspect:aspect.optional(),palette:z.enum(Object.keys(palettes)).optional()},'Modifier les variables du projet, ou préciser surfaceId et éventuellement id pour une exception.',modifier)
  outil('restaurer_theme',{...ref,complet:z.boolean().optional()},'Retirer une exception ou restaurer le thème du projet. Par défaut, sans cible, effacer aussi les couleurs locales. complet=false les conserve.',a=>modifier(a,true))
  outil('importer_theme',{...ref,css:z.string().max(120000)},'Importer les variables globales tweakcn de :root et .dark sur la cible.',a=>modifier({...a,...lireCSS(a.css),mode:'libre'}))
  if(options.gabarits)outil('appliquer_gabarit',{gabarit:z.enum(Object.keys(options.gabarits)),revision:z.number().int().optional()},
    'Appliquer un gabarit à tout le projet : thème, DESIGN.md, en-tête et pied de page communs. restaurer_theme le retire.',a=>{
      const t=options.theme
      if(a.revision!==undefined&&a.revision!==t.revision)throw Error('Le thème a changé. Relisez la palette.')
      const g=options.gabarits[a.gabarit]
      if(t.gabarit!==a.gabarit)quitter(t)
      regler(g,true)
      options.projet={...options.projet,design:g.design}
      return options.theme={styles:{'*':structuredClone(g.theme)},revision:t.revision+1,aspect:g.aspect??t.aspect,mode:'libre',gabarit:a.gabarit}
    })
  outil('exporter_theme',{},'Exporter les variables CSS et les exceptions du projet.',()=>({css:exporter(options.theme)}))
}
