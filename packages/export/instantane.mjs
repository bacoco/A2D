import {DataModel} from '@a2ui/web_core'
import {ancrage,origineHistorique} from './ancrage.mjs'
import {randomUUID} from 'node:crypto'

// Ne conserver que les branches du modèle lues par les liaisons de cette page.
// Les listes d’enfants du catalogue sont statiques, donc leur contexte est la racine.
function donneesLiees({components,dataModel}){
  const chemins=new Set()
  function visiter(valeur){
    if(!valeur||typeof valeur!=='object')return
    if(typeof valeur['@path']==='string')chemins.add(DataModel.resolvePath(valeur['@path']))
    Object.values(valeur).forEach(visiter)
  }
  visiter(components)
  const source=new DataModel(dataModel)
  if(chemins.has('/'))return source.get('/')
  const exporte=new DataModel()
  for(const chemin of [...chemins].sort((a,b)=>a.length-b.length)){
    if(source.hasPath(chemin)&&!exporte.hasPath(chemin))exporte.set(chemin,structuredClone(source.get(chemin)),true)
  }
  return exporte.get('/')
}

export function instantane({coeur,projet,theme},identifiant=randomUUID()){
  const noms=new Map(projet.noms)
  // Comme l’onglet Pages, suivre l’ordre du cœur. Un écran créé par MCP peut ne pas avoir de nom.
  const pages=coeur.instantane().filter(m=>m.createSurface.surfaceId!==projet.accueil?.id).map(({createSurface:surface})=>({
    nom:noms.get(surface.surfaceId)??surface.surfaceId,
    surface:{...surface,dataModel:donneesLiees(surface)}
  }))
  if(!pages.length)throw Error('Ajoutez une page à la maquette avant de l’exporter.')
  const elements=new Map(pages.map(({surface})=>[surface.surfaceId,new Set(surface.components.map(c=>c.id))]))
  const liens=projet.liens.filter(l=>elements.get(l.source)?.has(l.element)&&
    (elements.has(l.destination)||l.destination==='@retour'||/^https?:\/\//i.test(l.destination)))
  const {mode,aspect,gabarit,styles}=theme
  const journal=new Map(coeur.exporter?.().journal??[])
  for(const p of pages){
    const versions=journal.get(p.surface.surfaceId),derniere=versions?.at(-1),origine=origineHistorique(versions)
    if(origine)p.ancrages=p.surface.components.map(c=>ancrage(derniere.etat,derniere.numero,origine,projet.liens,c.id))
  }
  return {format:1,projetId:projet.espace,instantane:identifiant,revisionProjet:projet.revision,pages,liens:structuredClone(liens),theme:{mode,aspect,gabarit,revision:0,styles:structuredClone(styles)}}
}
