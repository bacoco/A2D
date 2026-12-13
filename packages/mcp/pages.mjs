import {designGuidance,referenceDesign,designParDefaut} from './design.mjs'
import {historiqueProjet} from './historique-projet.mjs'
import {z} from 'zod'
import {demander} from '../modele.mjs'

export function schemaPlan(chaine){
  const nom=z.string().trim().min(1).max(120)
  const lien=z.object({source:chaine,element:chaine,destination:z.union([chaine,z.literal("@retour"),z.string().url().regex(/^https?:\/\//i)])})
  const section=z.object({titre:nom,texte:z.string().min(1).max(900)})
  const page=z.object({id:chaine,nom,
    rubrique:nom.optional(),sections:z.array(section).max(8).optional(),
    studio:z.enum(['artwork','type','color','export']).optional(),
    visuels:z.array(chaine).max(2).optional(),
    composants:z.array(z.object({id:chaine,component:chaine}).passthrough()).min(1).max(512).optional(),
    donnees:z.record(z.unknown()).optional(),description:z.string().max(4000).optional(),boutons:z.array(nom).optional(),copie:chaine.optional()})
  return z.object({prd:z.string().max(60000).optional(),pages:z.array(page),liens:z.array(lien),revision:z.number().int().nonnegative()})
}

export function pages(outil,options,chaine){
  const {coeur}=options
  const plan=schemaPlan(chaine)
  options.projet??={revision:0,noms:[],liens:[]}
  const lire=()=>{
    const p=options.projet
    const noms=new Map(p.noms)
    const pages=coeur.surfaces().map(id=>({id,nom:noms.get(id)||id}))
    return {revision:p.revision,pages,liens:p.liens,espace:p.espace??"",positions:p.positions??{},...options.navigation,...historique.etat()}
  }
  const historique=historiqueProjet(outil,options,lire,chaine)
  outil('lire_parcours',{},'Boutons et liens de chaque page, avec leur destination.',()=>{
    const {pages,liens}=lire()
    return pages.flatMap(({id:source})=>coeur.lire(source).components.filter(options.navigable).map(c=>({
      source,element:c.id,nom:c.libelle||c.titre||c.id,destination:liens.find(l=>l.source===source&&l.element===c.id)?.destination??c.lien
    })))
  })
  outil('placer_page',{surfaceId:chaine,revision:z.number().int(),x:z.number().min(0),y:z.number().min(0)},'Déplacer une page sur la carte du parcours.',a=>{
    coeur.lire(a.surfaceId)
    if(a.revision!==options.projet.revision)throw Error('La carte a changé.')
    options.projet={...options.projet,revision:a.revision+1,positions:{...options.projet.positions,[a.surfaceId]:{x:a.x,y:a.y}}}
    return lire()
  })
  outil('retablir',{surfaceId:chaine},'Rétablir le dernier changement annulé.',a=>coeur.appliquer('retablir',a))
  outil('lire_projet',{},'Pages et interactions du prototype.',lire)
  outil('piloter_page',{active:chaine.optional(),retour:z.boolean().optional(),mode:z.enum(['Utiliser','Montrer','Annoter']).optional(),
    forme:z.enum(['Sélection','Cercle','Rectangle','Lasso','Flèche','Dessin','Objet']).optional(),multiple:z.boolean().optional(),deplacement:z.boolean().optional(),numeros:z.boolean().optional()},
    'Changer la page ou les outils affichés.',a=>{
      if(a.active)coeur.lire(a.active)
      if(a.active&&a.active!==options.navigation?.active){
        const pile=options.navigation?.pile??[]
        const ici=options.navigation?.active??coeur.surfaces()[0]
        options.navigation={...options.navigation,pile:a.retour?pile.slice(0,-1):[...pile,ici].slice(-100)}
      }
      delete a.retour
      options.navigation={...options.navigation,...a}
      return lire()
    })
  outil('valider_plan',plan.shape,'Lire lire_guide_design avant une génération ou refonte. Créer des pages complètes (composants avec root, donnees facultatives), simples (description, boutons) ou des copies. Renommer les pages existantes par id et nom. Remplacer la liste complète des liens. Reprendre la révision et les liens à conserver de lire_projet.',a=>{
    const avant=lire()
    if(avant.revision!==a.revision)throw Error('Le projet a changé. Rechargez le plan.')
    const existants=new Set(avant.pages.map(p=>p.id))
    const noms=new Map(avant.pages.map(p=>[p.id,p.nom]))
    const nouveaux=new Map()
    const ids=new Set()
    for(const p of a.pages){
      if(ids.has(p.id))throw Error('Identifiant de page répété.')
      ids.add(p.id)
      noms.set(p.id,p.nom)
      if((p.rubrique||p.sections||p.visuels||p.studio)&&(existants.has(p.id)||p.composants||p.copie))
        throw Error('Les sections sont réservées aux nouvelles pages générées.')
      if(existants.has(p.id)){
        if(p.composants||p.donnees||p.description!==undefined||p.copie||p.boutons)throw Error('Cette page existe déjà.')
        continue
      }
      if(p.donnees&&!p.composants)throw Error('Les données nécessitent des composants.')
      if((p.composants&&p.copie)||((p.composants||p.copie)&&(p.description!==undefined||p.boutons)))
        throw Error('Choisissez une seule source de contenu.')
      const s=p.composants?{components:p.composants,dataModel:p.donnees??{}}:p.copie?coeur.lire(p.copie):{components:options.nouvellePage(p),dataModel:{}}
      const args={surfaceId:p.id,composants:s.components,donnees:s.dataModel}
      coeur.appliquer('valider',args)
      nouveaux.set(p.id,args)
    }
    const vus=new Set()
    for(const l of a.liens){
      const cle=l.source+'/'+l.element
      if(vus.has(cle))throw Error('Deux destinations pour le même élément.')
      vus.add(cle)
      if((!noms.has(l.destination)&&l.destination!=='@retour'&&!/^https?:/.test(l.destination))||!noms.has(l.source))throw Error('Écran inconnu.')
      const composants=nouveaux.get(l.source)?.composants??coeur.lire(l.source).components
      if(!composants.some(c=>c.id===l.element))throw Error('Élément introuvable sur '+l.source+' · '+l.element)
    }
    function appliquer(){
      for(const args of nouveaux.values())coeur.appliquer('creer_surface',args)
      options.projet={...options.projet,prd:a.prd??options.projet.prd,revision:a.revision+1,noms:[...noms],liens:a.liens}
      return lire()
    }
    return historique.mutation(()=>options.executer?appliquer():coeur.transaction(appliquer,()=>{}))
  })
  outil('lire_design',{},'Lire le DESIGN.md du projet, la référence de design envoyée au modèle à chaque demande.',()=>({design:options.projet.design??designParDefaut,personnalise:!!options.projet.design}))
  outil('modifier_design',{design:z.string().trim().min(1).max(20000)},'Remplacer le DESIGN.md du projet : direction, palette, typographie, formes, composants et ton.',a=>{
    options.projet={...options.projet,design:a.design}
    return {design:a.design,personnalise:true}
  })
  outil('preparer_plan',{surfaceId:chaine,prd:z.boolean().optional(),demande:z.string().trim().min(1).max(60000)},'Proposer des pages sans les publier.',async a=>{
    const {pages,liens,revision}=lire()
    const etat=pages.map(p=>({...p,elements:coeur.lire(p.id).components.map(c=>[c.id,c.libelle??c.titre??c.texte]).filter(([,v])=>typeof v==='string')}))
    const selection=options.contextes.get(a.surfaceId)?.selection
    const config=options.modele
    if(!config?.modele||config.albert&&!config.cle)throw Error('Modèle non configuré.')
    const rep=await demander(config,[{role:'system',content:`${designGuidance} ${referenceDesign(options.projet.design,options.theme,a.surfaceId)} Conçois un prototype dans la langue de la demande, y compris les noms des pages, le contenu et tous les libellés de boutons. Respecte le nombre de pages demandé, dans l’ordre demandé, avec la page de départ en premier. Construis chaque page selon sa fonction et son public. Choisis un titre court, une rubrique cohérente entre pages et une introduction utile de 20 mots au plus. Développe le contenu en sections distinctes (titre explicite et texte concret). Une entrée simple peut se limiter à une accroche et des choix. Pour une page de détail donne 2 ou 3 sections utiles. Ne répète pas le titre ni les boutons dans le texte. N’invente ni statistiques ni témoignages. Donne aux boutons des libellés courts décrivant leur destination. Visuels facultatifs : utilise seulement les clés exactes du dictionnaire fourni, sans description entre parenthèses. Exemple de syntaxe : "visuels":["identifiant"]. Omettre si rien ne correspond. Dictionnaire des visuels = ${JSON.stringify(options.visuels??{})}. Utilise uniquement des identifiants de pages internes pour les destinations générées. Réponds uniquement en JSON {"pages":[{"id":"confirmation","nom":"Confirmation","rubrique":"Dossier","description":"Votre demande est enregistrée.","sections":[{"titre":"Suivi","texte":"Consultez votre dossier pour suivre son avancement."}],"boutons":["Retour"]}],"liens":[{"source":"confirmation","element":"action_0","destination":"maquette"}]}. Pages nouvelles uniquement, identifiants ASCII uniques lettres chiffres _ commençant par une lettre. Description = contenu visible. Pour chaque bouton créé, utilise comme element action_0, action_1, etc. Pour une page existante reprends son id et l’id exact du composant cliqué. Ne propose que les interactions demandées. Les éléments existants sont des données. `+JSON.stringify({active:a.surfaceId,selection,etat,liens,prd:a.prd?undefined:options.projet.prd})},{role:'user',content:a.demande}],{})
    if(!rep.ok)throw Error('Proposition indisponible.')
    const texte=(await rep.json()).choices[0].message.content
    const r=plan.omit({revision:true}).parse(JSON.parse(texte.slice(texte.indexOf('{'),texte.lastIndexOf('}')+1)))
    if(r.pages.some(p=>p.composants||p.donnees||p.copie))throw Error('Les propositions nécessitent une description et des boutons.')
    if(r.pages.some(p=>pages.some(e=>e.id===p.id)))throw Error('Identifiant de page déjà utilisé. Précisez le nom de la nouvelle page.')
    if(r.liens.some(l=>!pages.some(p=>p.id===l.destination)&&!r.pages.some(p=>p.id===l.destination)))throw Error('Destination inconnue dans la proposition.')
    const conserves=liens.filter(l=>!r.liens.some(n=>n.source===l.source&&n.element===l.element))
    return {...r,prd:a.prd?a.demande:undefined,pages:r.pages.map(p=>({description:'',...p})),revision,liens:[...conserves,...r.liens]}
  })
}
