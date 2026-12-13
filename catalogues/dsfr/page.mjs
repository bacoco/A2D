export const oeuvres={
  wave:['Katsushika Hokusai','Under the Wave off Kanagawa','ca. 1830–32'],
  wheat:['Vincent van Gogh','Wheat Field with Cypresses','1889']
}

// Each section, image, and action remains addressable in the editor.
export function nouvellePage({nom,description,boutons=[],rubrique,studio,sections=[],visuels=[]}){
  const composition=studio?undefined:visuels.length?'revue':sections.length||rubrique?'guide':undefined
  const blocs=[]
  if(rubrique)blocs.push({id:'rubrique',component:'Texte',texte:rubrique,taille:'petit'})
  if(description!==undefined||composition||studio){
    blocs.push({id:'titre',component:'Titre',texte:nom,niveau:1})
    if(description)blocs.push({id:'intro',component:'Texte',texte:description})
  }
  visuels.forEach((v,i)=>{
    if(!Object.hasOwn(oeuvres,v))throw Error("Visuel inconnu.")
    const [artiste,titre,date]=oeuvres[v]
    blocs.push({id:'visuel_'+i,component:'ContenuMedias',source:'/assets/'+v+'.jpg',alternative:titre,legende:artiste+'  ·  '+date})
  })
  sections.forEach(({titre,texte},i)=>{
    blocs.push({id:'section_'+i,component:'Titre',niveau:2,texte:titre},
      {id:'detail_'+i,component:'Texte',texte})
  })
  boutons.forEach((libelle,i)=>blocs.push({id:'action_'+i,component:'Bouton',libelle,action:{event:{name:'action_'+i}}}))
  return [{id:'root',component:'Page',enfants:blocs.map(c=>c.id),...(studio?{studio}:{}),...(composition?{composition}:{})},...blocs]
}

export function navigable(c){
  return ['Bouton','Lien'].includes(c.component)||typeof c.lien==='string'
}
