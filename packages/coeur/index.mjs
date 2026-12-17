import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual as egal} from 'node:util'
import Ajv from 'ajv/dist/2020.js'
import {RendererState} from '@a2ui/agent'
import {Catalog} from '@a2ui/web_core'
import {mapErrorToRendererMessage} from '@a2ui/web_core/processing'

const schema = nom => JSON.parse(readFileSync(new URL('v1_0/schemas/'+nom+'.json',import.meta.resolve('@a2ui/web_core'))))
const commun = schema('common_types')
const valide = new Ajv({strict:false,validateFormats:false}).addSchema(commun).compile(schema('catalog_definition'))
export function verifierCatalogue(doc){
  exige(valide(doc) && doc.protocolVersion==='1.0' && doc.components,'Catalogue invalide '+JSON.stringify(valide.errors))
  function visiter(v){
    if(!v || typeof v!=='object') return
    if(typeof v.$ref==='string'){
      const [fichier,chemin]=v.$ref.split('#')
      let cible=fichier==='common_types.json'?commun:fichier?null:doc
      for(const cle of (chemin??'').split('/').slice(1)) cible=cible && Object.hasOwn(cible,cle)?cible[cle]:undefined
      exige(cible!=null,'Référence inconnue '+v.$ref)
    }
    Object.values(v).forEach(visiter)
  }
  visiter(doc)
  for(const c of Object.values(doc.components)){
    for(const nom of [...c.allowedParents??[],...c.allowedChildren??[]])
      exige(nom==='Surface'||Object.hasOwn(doc.components,nom),'Type inconnu '+nom)
  }
}
import {borner,exige} from '../bornes.mjs'
export {borner}
const indexer = s => new Map(s?.components.map(c=>[c.id,c]))
const enveloppe = createSurface => ({version:'1.0',createSurface})
function branche(table,id){
  const vus=new Set()
  function lire(i,n){
    const c=table.get(i)
    exige(c&&!vus.has(i)&&n<=48,'Référence absente, répétée ou trop profonde',i)
    vus.add(i)
    if(Object.hasOwn(c,'enfants')){
      exige(Array.isArray(c.enfants),'Liste statique attendue',i)
      for(const enfant of c.enfants) lire(enfant,n+1)
    }
  }
  lire(id,0)
  return vus
}

// Les modèles écrivent souvent un nombre entre guillemets : le convertir quand le catalogue attend un nombre.
function nombres(document,component,proprietes={}){
  const schema=document.components[component]
  const champs=Object.assign({},...(schema?.allOf??[schema]).map(s=>s?.properties??{}))
  return Object.fromEntries(Object.entries(proprietes).map(([k,v])=>
    [k,['number','integer'].includes(champs[k]?.type)&&typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))?Number(v):v]))
}

export class Coeur {
  #journal=new Map()
  #retours=new Map()
  #suites=new Map()
  surfaces(){return [...this.#journal.keys()]}
  #abonnements=new Set()
  #diffusion=false
  // communs : {types, propres, derniers} fournis par le catalogue. Les composants de ces types (en-tête, pied de page…) restent
  // identiques sur toutes les surfaces, sauf leurs propriétés propres à chaque page.
  constructor(document,controle=()=>{},reorganiser,communs){
    this.communs=communs
    verifierCatalogue(document)
    this.document=document
    this.catalogue=Catalog.fromJson(document)
    this.controle=controle
    this.reorganiser=reorganiser
  }
  exporter(){return {journal:[...this.#journal],retours:[...this.#retours],suites:[...this.#suites]}}
  restaurer({journal,retours,suites=[]}){
    for(const [surfaceId,liste] of journal)for(const {etat} of liste){
      exige(etat.surfaceId===surfaceId,'Écran incohérent')
      this.appliquer('valider',{surfaceId,composants:etat.components,donnees:etat.dataModel})
    }
    this.#journal=new Map(journal)
    this.#retours=new Map(retours)
    this.#suites=new Map(suites)
  }
  transaction(fn,enregistrer){
    const avant=structuredClone(this.exporter())
    const abonnements=this.#abonnements
    const file=[]
    this.#abonnements=new Set([messages=>file.push(messages)])
    let r
    try{
      r=fn()
      exige(!r?.then,'Mutation asynchrone interdite')
      enregistrer()
    }catch(e){
      this.#journal=new Map(avant.journal)
      this.#retours=new Map(avant.retours)
      this.#suites=new Map(avant.suites)
      throw e
    }finally{this.#abonnements=abonnements}
    for(const messages of file)for(const abonne of abonnements)abonne(structuredClone(messages))
    return r
  }
  // Copie d'un composant commun sur la cible : même identifiant, propriétés propres de la cible conservées.
  #copie(source,cible){
    const propres=this.communs.propres??[]
    const c=Object.fromEntries(Object.entries(source).filter(([k])=>!propres.includes(k)))
    for(const k of propres)if(k in cible)c[k]=cible[k]
    return {...c,id:cible.id}
  }
  // Dans une transaction, publier les pages déjà simulées une fois chacune. Un commun
  // doit avoir la même valeur dans toutes ses copies avant de désactiver la diffusion.
  publierLot(pages){
    const finales=new Map(pages.map(s=>[s.surfaceId,s]))
    exige(finales.size===pages.length,'Écran répété')
    for(const s of pages){
      const avant=indexer(this.lire(s.surfaceId))
      for(const c of s.components){
        if(!this.communs?.types.includes(c.component)||egal(c,avant.get(c.id)))continue
        for(const id of this.surfaces()){
          const page=finales.get(id)??this.lire(id)
          for(const autre of page.components.filter(x=>x.component===c.component))
            exige(egal(autre,this.#copie(c,autre)),'Une copie partagée serait différente.',autre.id)
        }
      }
    }
    this.#diffusion=true
    try{
      for(const s of pages){
        this.appliquer('modifier_composants',{surfaceId:s.surfaceId,composants:s.components})
        exige(egal(this.lire(s.surfaceId),s),'Écart avec la proposition.')
      }
    }finally{this.#diffusion=false}
  }
  // Une nouvelle surface reprend les composants communs en place sur les autres.
  #reprendre(composants){
    const etats=[...this.#journal.values()].map(j=>j.at(-1)?.etat).filter(Boolean).reverse()
    composants.forEach((c,i)=>{
      if(!this.communs.types.includes(c.component))return
      const source=etats.map(e=>e.components.find(x=>x.component===c.component)).find(Boolean)
      if(source)composants[i]=this.#copie(source,c)
    })
  }
  // Un composant commun modifié sur une surface l'est sur toutes celles qui en ont un ; un refus ailleurs n'annule rien ici.
  #diffuser(surfaceId,modifies){
    const partages=this.communs?modifies.filter(c=>this.communs.types.includes(c.component)):[]
    if(!partages.length||this.#diffusion)return
    this.#diffusion=true
    try{
      for(const [autre,j] of this.#journal){
        if(autre===surfaceId)continue
        const etat=j.at(-1)?.etat
        const composants=partages.flatMap(c=>{const cible=etat?.components.find(x=>x.component===c.component);return cible?[this.#copie(c,cible)]:[]})
        if(composants.length)try{this.appliquer('modifier_composants',{surfaceId:autre,composants})}catch{}
      }
    }finally{this.#diffusion=false}
  }
  ecouter(fn){this.#abonnements.add(fn);return ()=>this.#abonnements.delete(fn)}
  instantane(){return [...this.#journal.keys()].map(id=>enveloppe(this.lire(id)))}
  lire(surfaceId,id){
    const s=structuredClone(this.#journal.get(surfaceId)?.at(-1)?.etat)
    exige(s,'Surface absente')
    if(id){
      const ids=branche(indexer(s),id)
      const table=indexer(s)
      s.components=[...ids].map(i=>table.get(i))
    }
    return s
  }
  versions(surfaceId){
    return structuredClone((this.#journal.get(surfaceId)??[]).map(({etat,origine,intervention,...v})=>v))
  }
  appliquer(operation,args,intervention){
    borner(args)
    const {surfaceId,id,parent,position,composants:bruts,donnees,cible}=structuredClone(args)
    const composants=Array.isArray(bruts)?bruts.map(c=>c&&typeof c==='object'?nombres(this.document,c.component,c):c):bruts
    const journal=this.#journal.get(surfaceId)??[]
    const suites=this.#suites.get(surfaceId)??[]
    const retours=this.#retours.get(surfaceId)??[]
    const avant=journal.at(-1)?.etat
    const initial=['creer_surface','valider'].includes(operation)
    exige(operation==='valider'||(initial?!avant:avant),initial?'Surface déjà créée':'Surface absente')
    const s=initial?{surfaceId,catalogId:this.catalogue.id,components:composants,dataModel:donnees??{}}:structuredClone(avant)
    if(operation==='creer_surface'&&this.communs)this.#reprendre(s.components)
    const table=indexer(s)
    const ancien=indexer(avant)
    if(operation==='ajouter_composant'){
      const liste=table.get(parent)?.enfants
      // Un ajout reste après les composants communs du début (en-tête) et avant ceux déclarés derniers (pied de page) ; sans rang, il va juste avant ces derniers.
      const type=id=>table.get(id)?.component,derniers=this.communs?.derniers??[]
      let debut=0,fin=liste?.length??0
      while(Array.isArray(liste)&&fin>0&&derniers.includes(type(liste[fin-1])))fin--
      while(Array.isArray(liste)&&debut<fin&&this.communs?.types.includes(type(liste[debut]))&&!derniers.includes(type(liste[debut])))debut++
      const rang=Math.min(Math.max(position??fin,debut),fin)
      exige(Array.isArray(liste)&&Number.isInteger(rang)&&rang>=0&&rang<=liste.length,'Emplacement invalide',parent)
      const doc=this.document
      function ajouter({id,component,proprietes}){
        exige(!table.has(id)&&typeof id==='string','Identifiant déjà utilisé',id)
        const c={...nombres(doc,component,proprietes),id,component}
        table.set(id,c)
        if(Array.isArray(c.enfants))c.enfants=c.enfants.map(ajouter)
        return id
      }
      liste.splice(rang,0,ajouter(args))
    }else if(operation==='remplacer_arbre'){
      // Une page refaite garde l'en-tête et le pied de page communs : sinon sa variante serait diffusée à tout le projet.
      if(this.communs)this.#reprendre(composants)
      table.clear()
      for(const c of composants)table.set(c.id,c)
      exige(table.size===composants.length,'Doublon')
    }else if(operation==='modifier_composants'){
      exige(composants.length && indexer({components:composants}).size===composants.length,'Liste vide ou doublon')
      for(const c of composants) table.set(c.id,c)
    }else if(operation==='retoucher'){
      const c=table.get(id)
      exige(c && !('id' in args.proprietes || 'component' in args.proprietes),'Identité immuable',id)
      Object.assign(c,nombres(this.document,c.component,args.proprietes))
    }else if(['deplacer_composant','retirer_composant'].includes(operation)){
      const origine=s.components.find(c=>c.enfants?.includes(id))
      exige(origine,'Impossible de détacher ce composant',id)
      origine.enfants.splice(origine.enfants.indexOf(id),1)
      if(operation==='retirer_composant'){
        for(const enfant of branche(table,id)) table.delete(enfant)
      }else{
        const liste=table.get(parent)?.enfants
        exige(liste&&Number.isInteger(position)&&position>=0&&position<=liste.length,'Position invalide',parent)
        liste.splice(position,0,id)
      }
    }else if(operation==='modifier_donnees'){
      s.dataModel=donnees
    }else if(operation==='annuler'||operation==='retablir'){
      const precedent=operation==='retablir'?suites.at(-1):args.version&&id?journal.find(v=>v.numero===args.version-1)?.etat:retours.at(-1)
      exige(precedent,'Aucune version précédente')
      const restau=indexer(precedent)
      if(id){
        exige(restau.has(id)&&table.has(id),'Annuler la version entière pour un ajout ou retrait',id)
        table.set(id,restau.get(id))
      }else{
        table.clear()
        for(const [k,v] of restau) table.set(k,v)
        s.dataModel=precedent.dataModel
      }
    }else exige(initial,'Opération inconnue')
    if(!initial) s.components=[...table.values()]
    borner(s)
    exige(table.size===s.components.length && branche(table,'root').size===table.size,'Doublon ou composant isolé')
    if(this.reorganiser&&(args.deplacement||['deplacer_composant','modifier_composants','retoucher'].includes(operation))){
      this.reorganiser(ancien,table)
      s.components=[...table.values()]
      exige(branche(table,'root').size===table.size,'Composant isolé après déplacement')
    }
    try{
      new RendererState([this.catalogue]).commit([enveloppe(s)])
    }catch(e){
      const {error}=mapErrorToRendererMessage(e,{version:'1.0',surfaceId})
      const indice=/^\/components\/(\d+)/.exec(error.path??'')?.[1]
      throw Object.assign(e,{erreur:{...error,composantId:s.components[indice]?.id}})
    }
    this.controle(s)
    if(operation==='valider') return {valide:true}
    const modifies=s.components.filter(c=>!egal(c,ancien.get(c.id)))
    const touches=[...modifies.map(c=>c.id),...[...ancien.keys()].filter(k=>!table.has(k))]
    const messages=initial?[enveloppe(s)]:[]
    if(!initial&&modifies.length) messages.push({version:'1.0',updateComponents:{surfaceId,components:modifies}})
    if(!initial&&!egal(avant.dataModel,s.dataModel))
      messages.push({version:'1.0',updateDataModel:{surfaceId,path:'/',value:s.dataModel}})
    const bilan={operation,touches,horsCible:cible?touches.filter(k=>k!==cible):[],numero:(journal.at(-1)?.numero??0)+Number(messages.length>0)}
    // Une intervention d’agent est attribuée à sa version, y compris après restauration.
    // Contrôler le résultat réel avant tout envoi, même si le catalogue a réorganisé la page.
    if(intervention){
      const {champ}=intervention
      exige(operation==='retoucher'&&egal(touches,[id])&&egal(table.get(id),{...ancien.get(id),[champ]:args.proprietes[champ]})
        &&!this.communs?.types.includes(table.get(id).component),'La retouche doit modifier un seul champ local.',id)
    }
    if(messages.length){
      if(operation==='annuler'&&!id)suites.push(avant)
      else if(operation==='retablir')suites.pop()
      else suites.length=0
      this.#suites.set(surfaceId,suites.slice(-49))
      if(operation==='annuler'&&!id) retours.pop()
      else if(avant) retours.push(avant)
      this.#retours.set(surfaceId,retours.slice(-49))
      // Distinguer une page recréée sous le même identifiant, même à numéro de version égal.
      const origine=initial?randomUUID():journal.at(-1)?.origine
      journal.push({etat:s,...bilan,origine,...intervention&&{intervention:structuredClone(intervention)}})
      this.#journal.set(surfaceId,journal.slice(-50))
      for(const fn of this.#abonnements) fn(structuredClone(messages))
      if(!initial)this.#diffuser(surfaceId,modifies)
    }
    return structuredClone({messages,...bilan})
  }
}
