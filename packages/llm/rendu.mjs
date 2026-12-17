import {randomUUID} from 'node:crypto'

// Le navigateur charge une copie éphémère, sans publier de version du projet.
export function rendusTemporaires(capturer){
  const vues=new Map()
  async function avecVue(surface,theme,lire){
    const essai=randomUUID()
    vues.set(essai,{surface,theme})
    try{return await lire(essai)}finally{vues.delete(essai)}
  }
  return {
    lire:id=>vues.get(id)?.surface,
    theme:id=>vues.get(id)?.theme,
    avecVue,
    verifier(surface,theme,cible){
      return avecVue(surface,theme,async essai=>{
        const capture=await capturer({surfaceId:surface.surfaceId,essai,controle:true,...(cible?{cible}:{})})
        if(!capture?.data||!Array.isArray(capture.defauts))throw Error('Rendu non vérifié.')
        return capture
      })
    }
  }
}

// Cette fonction autonome s'exécute dans le navigateur, une fois les polices et les images chargées.
export function defautsRendu(){
  const zone=document.querySelector('[data-numero] main')
  const defauts=[]
  const visibles=selecteur=>[...zone.querySelectorAll(selecteur)].filter(e=>e.getClientRects().length)
  if(!zone?.innerText.trim())return ['Le contenu principal est vide.']
  const titres=visibles('h1,h2,h3,h4,h5,h6')
  const niveaux=titres.map(e=>Number(e.tagName[1]))
  if(niveaux[0]!==1||niveaux.filter(n=>n===1).length!==1)defauts.push('Commence par un titre unique de niveau 1.')
  niveaux.forEach((n,i)=>{
    if(i>0&&n>niveaux[i-1]+1){
      const id=titres[i].closest('[data-noeud]')?.dataset.noeud
      defauts.push('Le bloc '+id+' rend un titre de niveau '+n+' après un niveau '+niveaux[i-1]+'. Insère un titre de section de niveau '+(niveaux[i-1]+1)+' avant ce bloc ou change de composant.')
    }
  })
  if(document.documentElement.scrollWidth>document.documentElement.clientWidth+1)defauts.push('La page déborde horizontalement.')
  for(const image of visibles('img')){
    if(!image.naturalWidth)defauts.push('Image non chargée.')
    if(!image.hasAttribute('alt'))defauts.push('Alternative d’image absente.')
  }
  return [...new Set(defauts)]
}
