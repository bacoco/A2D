import {joindreCharte,evaluer,mieux,revoir} from './controle-visuel.mjs'
import {createHash} from 'node:crypto'
import {contrats} from './contrats.mjs'
import {demander,joindre} from './modele.mjs'
import {designGuidance,referenceDesign} from '../mcp/design.mjs'

const lisible=r=>{const t=r.trim();return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}
// Le modèle imbrique parfois un composant entier dans enfants : il est remis à plat, remplacé par son identifiant.
export function aplatir(liste){
  const sortie=[]
  const ajouter=c=>{
    if(!c||typeof c!=='object')return c
    const copie={...c}
    if(Array.isArray(copie.enfants))copie.enfants=copie.enfants.map(e=>e&&typeof e==='object'&&typeof e.id==='string'?(ajouter(e),e.id):e)
    sortie.push(copie)
    return copie.id
  }
  for(const c of liste)ajouter(c)
  return sortie
}

/**
 * Refaire une page brouillon (gabarit du plan) avec le guide de design, en un seul appel : le modèle rend tous les
 * composants en JSON et les photos à produire ; le MCP valide, l'erreur revient au modèle deux fois au plus.
 * Le chat à outils ne convient pas ici : sur une refonte complète, il annonçait la page refaite sans l'avoir modifiée.
 */
export async function mettreEnForme(lire,config,doc,generer,{surfaceId,rang=1,total=1},options){
  if(!config?.modele||config.albert&&!config.cle)throw Error('Modèle non configuré.')
  const {pages,liens}=await lire('lire_projet')
  const page=pages.find(p=>p.id===surfaceId)
  if(!page)throw Error('page inconnue.')
  // L'état vit côté serveur : la maquette et la télécommande le montrent, même après un rechargement.
  const debut=Date.now()
  const suivre=etape=>lire('piloter_page',{miseEnForme:etape&&{page:surfaceId,nom:page.nom,rang,total,debut,etape}}).catch(()=>{})
  await suivre('Composition de la page')
  try{return {...await refaire(lire,config,doc,generer,surfaceId,page,liens,suivre,options),duree:Date.now()-debut}}
  finally{await suivre(null)}
}

async function refaire(lire,config,doc,generer,surfaceId,page,liens,suivre,{consigneRefonte='',preparerRefonte=v=>v,communs,verifier}){
  config={...config}
  const reference=config.charte?.(surfaceId)
  const originale=await lire('lire_surface',{surfaceId})
  const empreinte=createHash('sha256').update(JSON.stringify(originale)).digest('hex')
  const lies=liens.filter(l=>l.source===surfaceId).map(l=>l.element)
  const brouillon=preparerRefonte(originale.components,lies)
  const fixes=brouillon.filter(c=>communs?.types.includes(c.component))
  const projetDesign=await lire('lire_design')
  const design=referenceDesign(projetDesign.personnalise&&projetDesign.design,await lire('lire_theme'),surfaceId)
  const garder=lies.filter(id=>brouillon.some(c=>c.id===id))
  const messages=[{role:'system',content:designGuidance+'\n\n'+design+'\n\n'+
    'Tu refais une page brouillon produite par un gabarit (titre, paragraphes et boutons empilés). Applique le guide de design : choisis le mode de la page, compose une vraie première vue, donne à chaque partie le composant qui convient à son contenu, un seul bouton principal. Pas de légende sous les images, pas de cartes presque vides : un fait court tient dans une liste ou une ligne de chiffres clés. '+
    'Garde le sens, les faits et la langue du brouillon, sans inventer de chiffres ni de faits. Garde tels quels, avec leur id, les composants communs à toutes les pages (en-tête, pied de page). '+
    'Réponds par un seul objet JSON, sans texte autour : {"composants":[...],"photos":[...]}. '+
    'composants : la page entière, à plat, chaque composant avec id, component et ses propriétés, les enfants par identifiant ; le premier a l’id root. Chaque identifiant cité dans enfants existe dans la liste et n’a qu’un seul parent. '+
    'Respecte exactement les contrats du catalogue ci-dessous : noms des composants, propriétés obligatoires, valeurs permises. '+
    consigneRefonte+' '+
    (garder.length?'Garde ces identifiants et leur rôle : '+garder.join(', ')+' (les éléments liés portent la navigation vers d’autres pages). ':'')+
    (generer?'photos : de deux à quatre photographies réalistes du sujet à produire quand il s’agit d’un lieu, d’un bien, d’un produit ou d’une œuvre, ou quand la demande parle de photos, chacune {"cle":"/images/photo_1.png","description":"description précise de la photo","format":"paysage"|"portrait"|"carre"} ; utilise exactement la clé comme adresse (source) de l’image dans un composant, avec une alternative précise. Montre le sujet quand il s’y prête : un lieu, un bien, un produit, une œuvre. ':
      'photos : toujours [] ; aucune génération d’image n’est disponible, n’utilise que des images déjà présentes dans le brouillon. ')+
    '\n\nContrats du catalogue : '+contrats(doc.components)},
    {role:'user',content:'page « '+page.nom+' ». Brouillon : '+JSON.stringify(brouillon)}]
  if(reference?.brief)messages.at(-1).content+='\nBrief original du projet, à appliquer à cet écran : '+reference.brief
  joindreCharte(config,messages.at(-1),reference)
  const produites=new Map()
  let meilleur,essais=0
  let erreur='',capture
  for(let essai=0;essai<3;essai++){
    essais++
    if(erreur){
      const correction={role:'user',content:'Refusé par le serveur : '+erreur+' Corrige et renvoie l’objet JSON complet.'}
      if(capture&&config.vision)joindre(correction,capture,'Rendu refusé à corriger')
      capture=undefined
      messages.push(correction)
      await suivre('Correction demandée au modèle (essai '+(essai+1)+'/3)')
    }
    let contenu
    try{
      const rep=await demander({...config,delai:600000},messages,{response_format:{type:'json_object'}})
      if(!rep.ok)throw Error('Le modèle a répondu HTTP '+rep.status+'.')
      contenu=(await rep.json())?.choices?.[0]?.message?.content??''
    }catch(e){if(meilleur)break;throw e}
    messages.push({role:'assistant',content:contenu})
    let r
    try{r=lisible(contenu)}catch{erreur='réponse qui n’est pas un objet JSON.';continue}
    if(!Array.isArray(r?.composants)||r.composants.some(c=>!c||typeof c.id!=='string')){erreur='liste de composants invalide.';continue}
    const composants=preparerRefonte(aplatir(r.composants),lies)
    const absents=fixes.filter(c=>!composants.some(v=>v.id===c.id&&v.component===c.component))
    if(absents.length){erreur='composants communs manquants : '+absents.map(c=>c.id).join(', ');continue}
    for(const c of fixes)composants[composants.findIndex(v=>v.id===c.id)]=c
    // Une clé de photo est une adresse d'image : elle ne peut pas coïncider avec un texte ou un identifiant remplacé plus bas.
    const photos=generer&&Array.isArray(r.photos)?r.photos.filter((p,i,l)=>/^\/images\/[\w-]+\.(?:png|jpe?g|webp)$/.test(p?.cle)&&typeof p.description==='string'&&l.findIndex(q=>q?.cle===p.cle)===i).slice(0,4):[]
    const manquants=garder.filter(id=>!composants.some(c=>c?.id===id))
    // Une photo demandée doit être montrée : le modèle en annonçait quatre et n'en plaçait qu'une.
    const texteComposants=JSON.stringify(composants)
    const absentes=photos.filter(p=>!texteComposants.includes(JSON.stringify(p.cle)))
    if(absentes.length){erreur='photos demandées mais placées dans aucun composant : '+absentes.map(p=>p.cle).join(', ')+'. Place chacune dans la page, comme source d’une image (galerie, colonnes, cartes).';continue}
    // Une adresse d'image inventée s'affiche cassée : seules les images du brouillon et les photos demandées sont permises.
    const image=/"(\/[\w/.-]+\.(?:png|jpe?g|webp|svg))"/g
    const permises=new Set([...JSON.stringify(brouillon).matchAll(image)].map(m=>m[1]).concat(photos.map(p=>p.cle)))
    const inventees=[...new Set([...texteComposants.matchAll(image)].map(m=>m[1]).filter(s=>!permises.has(s)))]
    if(inventees.length){erreur='images qui n’existent pas : '+inventees.join(', ')+'. Pour montrer une photo, déclare-la dans photos avec sa clé et une description.';continue}
    if(manquants.length){erreur='identifiants à garder absents : '+manquants.join(', ')+'.';continue}
    try{await lire('valider',{surfaceId,composants,donnees:originale.dataModel})}catch(e){erreur=e.message;continue}
    // Les photos ne sont produites qu'une fois la page acceptée ; le composant d'une photo impossible est retiré, signalé dans le bilan.
    const sources={},refusees=[]
    for(const [i,p] of photos.entries()){
      await suivre('Photo '+(i+1)+'/'+photos.length)
      const demande={description:p.description.slice(0,2000),format:['paysage','portrait','carre'].includes(p.format)?p.format:'paysage'}
      const cle=JSON.stringify(demande)
      try{
        if(!produites.has(cle))produites.set(cle,(await generer(demande)).source)
        sources[p.cle]=produites.get(cle)
      }
      catch{refusees.push(p.cle)}
    }
    const remplacer=v=>typeof v==='string'&&Object.hasOwn(sources,v)?sources[v]:Array.isArray(v)?v.map(remplacer):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,remplacer(x)])):v
    const retires=new Set(composants.filter(c=>Object.values(c).some(v=>refusees.includes(v))).map(c=>c.id))
    const final=remplacer(composants).filter(c=>!retires.has(c.id)).map(c=>Array.isArray(c.enfants)?{...c,enfants:c.enfants.filter(id=>!retires.has(id))}:c)
    try{await lire('valider',{surfaceId,composants:final,donnees:originale.dataModel})}catch(e){erreur=e.message;continue}
    await suivre('Vérification du rendu')
    const rendu=await verifier({...originale,components:final})
    if(rendu.defauts.length){erreur=rendu.defauts.join(' ');capture=rendu.data;continue}
    if(reference)await suivre('Évaluation indépendante')
    const avis=reference&&await evaluer(config,reference,rendu.data)
    if(!meilleur||mieux(avis,meilleur.avis))meilleur={final,avis,refusees,sources}
    if(!revoir(avis))break
    erreur=avis.correction
    capture=rendu.data
  }
  if(!meilleur)throw Error('Mise en forme refusée : '+erreur)
  const {final,avis,refusees,sources}=meilleur
  if(JSON.stringify(await lire('lire_surface',{surfaceId}))!==JSON.stringify(originale))
    throw Error('la page a été modifiée pendant la mise en forme ; votre version est conservée.')
  reference?.verifier()
  await lire('remplacer_arbre',{surfaceId,composants:final,empreinte,...(reference?{revisionDesign:reference.revision}:{})})
  return {modifie:true,essais,avis,photos:Object.keys(sources).length,photosRefusees:refusees,composants:final.length}
}
