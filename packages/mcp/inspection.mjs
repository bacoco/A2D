import {z} from 'zod'
import {isDeepStrictEqual} from 'node:util'
import {ouvrirVue} from '../rendu/vue.mjs'
import {avecChrome} from '../charte/mesure.mjs'

// Les déclarations restent distinctes des pixels mesurés. Une variable déclarée peut être
// héritée, retraduite pour le contraste ou sans effet sur la propriété du composant.
export function declarations(theme,aspect,selection){
  const variables=new Map()
  for(const portee of selection){
    const regles=theme.styles[portee]
    for(const origine of aspect==='dark'?(regles?.darkIndependant?['dark']:['light','dark']):['light']){
      for(const [nom,valeur] of Object.entries(regles?.[origine]??{}))
        variables.set(nom,{nom,portee,origine,valeur})
    }
  }
  return [...variables.values()]
}

function decrire({surface,theme},id,liens){
  const {components,surfaceId}=surface
  const element=components.find(c=>c.id===id)
  if(!element)throw Error('Élément absent de cette version.')
  const parents=[]
  let courant=element
  while((courant=components.find(c=>c.enfants?.includes(courant.id))))parents.unshift(courant.id)
  const portees=['*',surfaceId,...[...parents,id].map(k=>surfaceId+'/'+k)]
  const variables=Object.fromEntries(['light','dark'].map(a=>[a,declarations(theme,a,portees)]))
  const destination=liens.find(l=>l.source===surfaceId&&l.element===id)?.destination??
    (typeof element.lien==='string'?element.lien:undefined)
  return {component:element.component,parent:parents.at(-1),enfants:element.enfants??[],
    action:element.action?.event?.name,destination,mode:theme.mode,variables,mesures:[]}
}

// Fonction autonome exécutée dans la vue temporaire, sans cliquer et sans lire la saisie.
export function mesurerElement({id,noms}){
  const racine=document.querySelector('[data-surface]')
  const enfant=racine.querySelector('[data-enfant="'+CSS.escape(id)+'"]')
  const noeud=racine.querySelector('[data-noeud="'+CSS.escape(id)+'"]')
  const champ=noeud?.querySelector('input:not([type=hidden]),textarea,select')
  const direct=noeud?.firstElementChild
  // Un conteneur ne doit pas prendre les mesures de son premier enfant A2UI.
  const cellule=racine.querySelector('[data-case="'+CSS.escape(id)+'"]')
  const el=enfant??cellule??(champ&&champ.closest('[data-noeud]')===noeud?champ:
    direct&&!direct.matches('[data-noeud]')?direct:noeud)
  const alertes=[]
  const largeur=window.innerWidth
  if(document.documentElement.scrollWidth>document.documentElement.clientWidth+1)alertes.push('La page déborde horizontalement.')
  if(!el?.getClientRects().length||getComputedStyle(el).visibility!=='visible')
    return {largeur,alertes:[...alertes,'Élément non visible.']}
  const css=getComputedStyle(el)
  const cadre=el.getBoundingClientRect()
  if(cadre.left< -1||cadre.right>largeur+1||el.scrollWidth>el.clientWidth+1&&el.clientWidth)
    alertes.push('L’élément déborde horizontalement.')
  for(const bloc of [el,...el.querySelectorAll('*')]){
    if(!bloc.clientWidth||!bloc.textContent?.trim())continue
    const style=getComputedStyle(bloc)
    const coupe=axe=>['hidden','clip'].includes(axe)
    if(bloc.scrollHeight>bloc.clientHeight+1&&coupe(style.overflowY)||
       bloc.scrollWidth>bloc.clientWidth+1&&coupe(style.overflowX)){
      alertes.push('Du texte est peut-être coupé.')
      break
    }
  }
  const arrondir=v=>Math.round(v*10)/10
  // Le lien d’un descendant A2UI n’est pas celui du conteneur.
  const liens=el.matches('a[href]')?[el]:[...el.querySelectorAll('a[href]')]
  const lien=liens.find(a=>a.closest('[data-noeud],[data-enfant]')===(enfant??noeud))
  const texte=el.labels?.[0]?.innerText??el.innerText
  return {largeur,alertes,rendu:{
    balise:el.localName,texte:texte?.trim().slice(0,160),lien:lien?.getAttribute('href'),
    largeur:arrondir(cadre.width),hauteur:arrondir(cadre.height),
    marge:css.margin,interieur:css.padding,rayon:css.borderRadius,
    police:css.fontFamily,taille:css.fontSize,graisse:css.fontWeight,interligne:css.lineHeight,
    couleur:css.color,fond:css.backgroundColor,
    variables:Object.fromEntries(noms.map(nom=>[nom,css.getPropertyValue('--'+nom).trim()]))
  }}
}

async function mesurer(chrome,o,{surface,theme},id,fiche){
  const base=o.urlLocale
  if(!base)throw Error('Serveur local absent.')
  for(const aspect of ['light','dark']){
    await o.rendus.avecVue(surface,{...theme,aspect},async essai=>{
      const page=await chrome.newPage({viewport:{width:390,height:900},colorScheme:aspect,reducedMotion:'reduce',serviceWorkers:'block'})
      try{
        page.setDefaultTimeout(9000)
        // Seule l’application locale et sa copie immuable sont nécessaires à la mesure.
        const vue=base+'?capture='+encodeURIComponent(surface.surfaceId)+'&essai='+essai
        await ouvrirVue(page,base,vue,essai)
        await page.waitForSelector('style[data-theme-prototype][data-aspect="'+aspect+'"]',{state:'attached'})
        await page.waitForSelector('[data-surface] [data-noeud="root"]',{state:'attached'})
        for(const width of [390,1440]){
          if(width!==390)await page.setViewportSize({width,height:900})
          await page.evaluate(async()=>{
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
            await Promise.all([document.fonts.ready,...Array.from(document.images,i=>i.decode().catch(()=>{}))])
          })
          const noms=fiche.variables[aspect].map(v=>v.nom)
          fiche.mesures.push({aspect,...await page.evaluate(mesurerElement,{id,noms})})
        }
      }finally{await page.close()}
    })
  }
}

// Les clients MCP partagent le même atelier et la même limite de travail en cours.
const enCours=new WeakSet()
export function inspection(outil,o,chaine){
  outil('inspecter_element',{surfaceId:chaine,id:chaine,proposition:z.string().uuid().optional()},
    'Mesurer un élément à 390 et 1440 px, en clair et sombre. Une proposition de retouche ou de modifications compare aussi le rendu si tout le reste est accepté. Lecture seule.',
    async args=>{
      if(enCours.has(o))throw Error('Inspection en cours. Réessayez ensuite.')
      const {id,surfaceId,proposition}=args
      function lire(){
        const courant={surface:o.coeur.lire(surfaceId),theme:o.theme}
        const version=o.coeur.versions(surfaceId).at(-1)?.numero
        const candidat=!proposition?undefined:o.propositions.get(surfaceId)?.proposition===proposition?
          o.apercuModifications(args):o.retouches.apercu(args)
        return {courant,candidat,version,liens:o.projet.liens}
      }
      const etat=lire()
      const {courant,candidat,version,liens}=etat
      const avant=decrire(courant,id,liens)
      const apres=candidat&&decrire(candidat,id,liens)
      enCours.add(o)
      try{
        await avecChrome(async chrome=>{
          await mesurer(chrome,o,courant,id,avant)
          if(apres)await mesurer(chrome,o,candidat,id,apres)
        },{local:true})
      }catch{
        throw Error('Mesure impossible. Vérifiez la construction de Shape et le navigateur local (CHROME_PATH), puis réessayez.')
      }finally{enCours.delete(o)}
      if(!isDeepStrictEqual(etat,lire()))throw Error('La page ou le thème a changé. Relancez la mesure.')
      const alertes=[]
      if(apres){
        if(avant.destination!==apres.destination||avant.mesures.some((m,i)=>m.rendu?.lien!==apres.mesures[i].rendu?.lien))
          alertes.push('La destination change.')
        if(avant.action!==apres.action)alertes.push('L’action change.')
      }
      return {surfaceId,id,version,revisionTheme:courant.theme.revision,avant,apres,alertes}
    })
}
