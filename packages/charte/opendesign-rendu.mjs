import {avecChrome} from './mesure.mjs'
import {ouvrirVue} from '../rendu/vue.mjs'

export async function apercusOpenDesign(o,surface,theme){
  const base=o.urlLocale
  if(!base)throw Error('Serveur de prévisualisation absent.')
  const captures=[]
  return avecChrome(async chrome=>{
    const page=await chrome.newPage({viewport:{width:1160,height:840},reducedMotion:'reduce',serviceWorkers:'block'})
    try{
      for(const aspect of ['light','dark'])for(const courant of [o.theme,theme]){
        await o.rendus.avecVue(surface,{...courant,aspect},async essai=>{
          const vue=base+'?capture='+encodeURIComponent(surface.surfaceId)+'&essai='+essai
          await ouvrirVue(page,base,vue,essai)
          await page.waitForSelector('style[data-theme-prototype][data-aspect="'+aspect+'"]',{state:'attached'})
          await page.waitForSelector('[data-surface] [data-noeud="root"]')
          await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))})
          captures.push(await page.screenshot())
        })
        await page.unrouteAll({behavior:'wait'})
      }
      return captures
    }finally{await page.close()}
  },{local:true})
}
