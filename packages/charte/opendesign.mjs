import postcss from 'postcss'
import {formatHex,parse,converter,wcagContrast} from 'culori'
import polices from '../themes/polices.json' with {type:'json'}

const couleurs=new Set(['background','foreground','primary','primary-foreground','secondary','secondary-foreground','card','card-foreground','muted','muted-foreground','accent','accent-foreground','border','input','ring','destructive','destructive-foreground'])
const alias={bg:'background',fg:'foreground',surface:'card','surface-warm':'secondary','fg-2':'secondary-foreground','accent-on':'primary-foreground','font-body':'font-sans','font-display':'font-serif','text-base':'taille-corps','text-2xl':'taille-titre','radius-md':'radius','space-1':'spacing',danger:'destructive'}
const guideRoles={Primary:'primary',Secondary:'secondary',Surface:'background',Text:'foreground',Danger:'destructive'}
const typographie=new Set(['font-sans','font-serif','font-mono','taille-corps','taille-titre','radius','spacing','letter-spacing'])
const rgb=converter('rgb')
function valeur(role,brut){
  if(couleurs.has(role)){
    const c=parse(brut)
    if(c&&(c.alpha===undefined||c.alpha===1))return formatHex(c)
  }else if(typographie.has(role)&&role.startsWith('font-')){
    const famille=brut.split(',')[0].trim().replace(/^['"]|['"]$/g,'')
    const police=polices.google.find(p=>p.nom.toLowerCase()===famille.toLowerCase())
    if(police)return police.pile
  }else if(/^\d{1,2}(\.\d+)?px$/.test(brut)){
    const n=parseFloat(brut)
    if(role==='taille-corps'&&n>=12&&n<=24||role==='taille-titre'&&n>=24&&n<=72||role==='radius'&&n<=40||role==='spacing'&&n>=2&&n<=12)return brut
  }
}
function declarations(css){
  const r={light:new Map(),dark:new Map()},ignores=[]
  if(!css)return {r,ignores}
  postcss.parse(css).walkRules(regle=>{
    const aspect=regle.parent.type==='root'&&(/^(?:\.dark|\[data-theme=['"]?dark['"]?\])$/.test(regle.selector.trim())?'dark':regle.selector.trim()===':root'?'light':null)
    for(const d of regle.nodes??[]){
      if(d.type!=='decl'||!d.prop.startsWith('--'))continue
      const nom=d.prop.slice(2)
      if(aspect)r[aspect].set(nom,d.value.trim())
      else ignores.push({aspect:'hors périmètre',nom,valeur:d.value.slice(0,160)})
    }
  })
  return {r,ignores}
}
export function lireOpenDesign({manifest,css,design}){
  const nom=design.match(/^#\s+([^\n]+)/m)?.[1]?.trim()||'Charte OpenDesign'
  let meta={name:nom}
  if(manifest){
    meta=JSON.parse(manifest)
    if(meta.schemaVersion!=='od-design-system-project/v1'||typeof meta.name!=='string'||meta.files?.design!=='DESIGN.md'||meta.files?.tokens!=='tokens.css')throw Error('Manifeste OpenDesign v1 incompatible.')
  }
  const {r,ignores}=declarations(css)
  const guide=Object.fromEntries([...design.matchAll(/^\s*-\s*\*\*(Primary|Secondary|Surface|Text|Danger):\*\*\s*`(#[\da-fA-F]{6})`/gm)].map(m=>[guideRoles[m[1]],m[2].toLowerCase()]))
  const policeGuide=design.match(/\bprimary=([^,\n]+)/i)?.[1]?.trim()
  const lignes=[]
  for(const [aspect,tokens] of Object.entries(r)){
    const proposes=new Map()
    for(const [nom,brut] of tokens){
      // Les systèmes « bg/fg/accent » donnent au mot accent le rôle de leur action principale.
      const role=nom==='accent'&&!tokens.has('primary')&&tokens.has('accent-on')?'primary':nom==='muted'&&tokens.has('fg')?'muted-foreground':alias[nom]??nom
      const v=valeur(role,brut)
      if(v===undefined||proposes.has(role))ignores.push({aspect,nom,valeur:brut.slice(0,160)})
      else proposes.set(role,{aspect,nom,role,valeur:v})
    }
    for(const l of proposes.values()){
      const conflit=aspect==='light'&&(l.role==='font-sans'?policeGuide&&(!l.valeur.toLowerCase().includes(policeGuide.toLowerCase()))?policeGuide:undefined:guide[l.role]&&guide[l.role]!==l.valeur?guide[l.role]:undefined)
      lignes.push({...l,id:aspect+'/'+l.role,...conflit&&{guide:conflit},typographie:typographie.has(l.role)})
    }
  }
  return {nom:meta.name.slice(0,60),lignes,ignores:ignores.slice(0,160),guide:design.slice(0,20000),sombre:lignes.some(l=>l.aspect==='dark')}
}

// Adapter la teinte secondaire au fond tout en conservant autant que possible sa couleur.
function lisible(encre,fond){
  if(!encre||!fond||wcagContrast(encre,fond)>=4.5)return encre
  const a=rgb(encre),b=rgb(wcagContrast('#000',fond)>wcagContrast('#fff',fond)?'#000':'#fff')
  for(let i=1;i<=100;i++){
    const c=formatHex({mode:'rgb',r:a.r+(b.r-a.r)*i/100,g:a.g+(b.g-a.g)*i/100,b:a.b+(b.b-a.b)*i/100})
    if(wcagContrast(c,fond)>=4.5)return c
  }
  return formatHex(b)
}
export function composerOpenDesign(analyse,choix,theme){
  const selection=analyse.lignes.filter(l=>choix.includes(l.id))
  if(!selection.length)throw Error('Choisissez au moins une valeur à appliquer.')
  const ancien=theme.styles['*']??{light:{},dark:{}}
  const global={light:{...ancien.light},dark:{...(!ancien.darkIndependant&&ancien.light),...ancien.dark},darkIndependant:true}
  const corrections=[]
  for(const l of selection)global[l.aspect][l.role]=l.valeur
  for(const [aspect,vars] of [['light',global.light],['dark',global.dark]]){
    for(const [texte,fond] of [['foreground','background'],['muted-foreground','background'],['primary-foreground','primary'],['secondary-foreground','secondary'],['card-foreground','card'],['accent-foreground','accent']]){
      if(!selection.some(l=>l.aspect===aspect&&(l.role===texte||l.role===fond)))continue
      if(!vars[fond])continue
      const initial=vars[texte]
      if(!initial&&texte==='muted-foreground')continue
      const v=lisible(initial??vars.foreground??'#fff',vars[fond])
      if(v!==initial){vars[texte]=v;corrections.push({aspect,role:texte,avant:initial??'automatique',apres:v,raison:'Contraste de texte ≥ 4,5:1'})}
    }
  }
  const mode=theme.mode==='libre'||selection.some(l=>l.typographie)?'libre':'personnalise'
  return {global,mode,corrections,selection}
}
