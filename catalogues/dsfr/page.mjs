export const oeuvres={
  wave:['Katsushika Hokusai','Under the Wave off Kanagawa','ca. 1830–32'],
  wheat:['Vincent van Gogh','Wheat Field with Cypresses','1889']
}

// Each section, image, and action remains addressable in the editor.
export function nouvellePage({nom,description,boutons=[],studio,sections=[],visuels=[]}){
  const composition=!studio&&visuels.length?'revue':undefined
  const blocs=[]
  if(description!==undefined||composition||studio||sections.length){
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
  // Toute page DSFR porte le bloc-marque : en-tête au début, pied de page à la fin (hors studio).
  if(!studio)blocs.unshift({id:'marque_entete',component:'Entete'}),blocs.push({id:'marque_pied',component:'PiedPage'})
  return [{id:'root',component:'Page',enfants:blocs.map(c=>c.id),...(studio?{studio}:{}),...(composition?{composition}:{})},...blocs]
}

// Le gabarit commun du projet : ces composants restent identiques sur toutes les pages, sauf la rubrique courante du menu.
export const communs={types:['Entete','EnteteConnectee','PiedPage','LiensEvitement'],propres:['rubriqueActive'],derniers:['PiedPage']}

export function navigable(c){
  return ['Bouton','Lien'].includes(c.component)||typeof c.lien==='string'
}

// Page d'accueil d'un projet neuf. Le serveur la retire dès qu'une première page est créée, si elle n'a pas été modifiée.
export const accueil=[
  {id:'root',component:'Page',composition:'revue',enfants:['logo','rubrique','titre','intro','exemples','fin']},
  {id:'logo',component:'ContenuMedias',source:'/assets/a2d.svg',alternative:'Logo Shape',legende:'Agent to Design · de la demande à la maquette'},
  {id:'rubrique',component:'Texte',texte:'Nouveau projet',taille:'petit'},
  {id:'titre',component:'Titre',texte:'Bienvenue dans Shape',niveau:1},
  {id:'intro',component:'Texte',taille:'chapeau',texte:'Dessinez une page à main levée, ou décrivez-la à l’écrit ou à la voix : Shape la construit ici avec de vrais composants, puis vous la corrigez en parlant, en écrivant ou en cliquant.'},
  {id:'exemples',component:'MiseEnAvant',titre:'Pour commencer, dessinez, dites ou écrivez',
    texte:'Dessinez les blocs dans cette fenêtre (télécommande, Édition puis Dessiner) en décrivant chacun à voix haute.\n«\u00a0Crée une application de prise de rendez-vous en trois pages.\u00a0»\n«\u00a0Ajoute une page Contact reliée au bouton Envoyer.\u00a0»\n«\u00a0Passe le thème en couleurs chaudes.\u00a0»'},
  {id:'fin',component:'Texte',taille:'petit',texte:'Cette page d’accueil disparaît dès que vous créez votre première page. «\u00a0Nouveau projet\u00a0» la fait revenir.'}
]

// Ces composants produisent leur propre h3 dans react-dsfr, même sans champ niveau.
export const consigneRefonte='Chaque Grille contient exclusivement des Colonne dont la somme des largeurs vaut exactement 12 pour cette ligne. Une Colonne unique occupe 12 unités. Sans juxtaposition, place directement le bloc dans son parent. Carte, Tuile, Accordeon, Transcription, MiseEnAvant et Alerte avec titre produisent un titre de niveau 3. Place-les sous un titre de section de niveau 2, jamais directement après le titre principal de niveau 1.'

// Ancien brouillon de plan. Ne pas toucher à l'accueil, à la navigation ni aux textes personnalisés.
export function preparerRefonte(composants,liens){
  const root=composants.find(c=>c.id==='root')
  const premier=composants.find(c=>c.id==='rubrique')
  const retirer=root?.composition==='guide'&&premier?.component==='Texte'&&premier.taille==='petit'&&
    root.enfants?.[0]==='marque_entete'&&root.enfants[1]==='rubrique'&&root.enfants[2]==='titre'&&!liens.includes('rubrique')
  // Si les proportions se convertissent exactement en douzièmes, corriger l’unité sans changer le rapport.
  const table=new Map(composants.map(c=>[c.id,c]))
  const largeurs=new Map()
  for(const ligne of composants){
    if(ligne.component!=='Grille'||!Array.isArray(ligne.enfants)||!ligne.enfants.length)continue
    const colonnes=ligne.enfants.map(id=>table.get(id))
    if(!colonnes.every(c=>c?.component==='Colonne'&&Number.isSafeInteger(c.largeur)&&c.largeur>0&&c.largeur<=12))continue
    const somme=colonnes.reduce((n,c)=>n+c.largeur,0)
    if(somme!==12&&colonnes.every(c=>12*c.largeur%somme===0))
      for(const c of colonnes)largeurs.set(c,12*c.largeur/somme)
  }
  return composants.filter(c=>!retirer||c!==premier).map(c=>{
    if(largeurs.has(c))return {...c,largeur:largeurs.get(c)}
    if(c!==root||root.composition!=='guide')return c
    const {composition,...page}=root
    if(retirer)page.enfants=page.enfants.filter(id=>id!=='rubrique')
    return page
  })
}
