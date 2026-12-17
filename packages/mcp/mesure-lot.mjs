import {ouvrirVue} from '../rendu/vue.mjs'
import {formatHex8} from 'culori'
import {avecChrome} from '../charte/mesure.mjs'

// Les marqueurs des enfants peuvent se trouver directement sur un contrôle.
// Ne jamais attribuer au parent la couleur ou le rayon d’un enfant marqué.
function observer(){
  const repere='[data-noeud],[data-enfant]'
  const resultats=[]
  for(const zone of document.querySelectorAll(repere)){
    const champ=zone.querySelector('input:not([type=hidden]),textarea,select')
    const direct=zone.firstElementChild
    const cellule=zone.closest('[data-case]')
    const cible=zone.hasAttribute('data-enfant')?zone:
      cellule?.dataset.case===zone.dataset.noeud?cellule:
      champ&&champ.closest(repere)===zone?champ:
      direct&&!direct.matches(repere)?direct:zone
    if(!cible.getClientRects().length||!cible.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
    const style=getComputedStyle(cible)
    const fond=style.backgroundColor==='rgba(0, 0, 0, 0)'?getComputedStyle(zone).backgroundColor:style.backgroundColor
    resultats.push([zone.dataset.enfant??zone.dataset.noeud,{fond,rayon:style.borderRadius}])
  }
  return resultats
}

export const hex=v=>{
  const h=formatHex8(v)
  return h?.endsWith('ff')?h.slice(0,7):h
}

// Mesurer sur les copies éphémères de l’atelier, y compris le thème proposé.
// Les requêtes du navigateur restent sur le serveur local de cette instance.
const enCours=new WeakSet()
export async function mesurer(o,surfaces,theme,aspect,proposition){
  if(!o.rendus?.avecVue||!o.urlLocale)throw Error('Le rendu de l’atelier est nécessaire pour mesurer ces styles.')
  if(enCours.has(o))throw Error('Mesure déjà en cours. Réessayez ensuite.')
  enCours.add(o)
  try{
    return await avecChrome(async chrome=>{
      async function relever(t,ton){
        const styles=new Map()
        for(const s of surfaces){
          await o.rendus.avecVue(s,{...t,aspect:ton},async essai=>{
            const page=await chrome.newPage({viewport:{width:1440,height:900},colorScheme:ton,reducedMotion:'reduce',serviceWorkers:'block'})
            page.setDefaultTimeout(8000)
            try{
              const vue=o.urlLocale+'?capture='+encodeURIComponent(s.surfaceId)+'&essai='+essai
              await ouvrirVue(page,o.urlLocale,vue,essai)
              await page.waitForSelector('style[data-theme-prototype][data-aspect="'+ton+'"]',{state:'attached'})
              await page.waitForSelector('[data-numero]',{state:'attached'})
              await page.evaluate(()=>document.fonts.ready.then(()=>true))
              for(const [id,v] of await page.evaluate(observer))
                styles.set(s.surfaceId+'/'+id,{fond:hex(v.fond),rayon:v.rayon})
            }finally{await page.close()}
          })
        }
        return styles
      }
      if(!proposition)return relever(theme,aspect)
      const vues={}
      for(const ton of ['light','dark']){
        const [avant,apres]=await Promise.all([relever(theme,ton),relever(proposition,ton)])
        vues[ton]={avant,apres}
      }
      return vues
    },{local:true})
  }catch{throw Error('Mesure impossible. Vérifiez le navigateur local et la construction de Shape.')}
  finally{enCours.delete(o)}
}
