import {createHash,randomUUID} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {z} from 'zod'
import {wcagContrast} from 'culori'
import {borner} from '../bornes.mjs'
import {mesurer} from './mesure.mjs'
import {analyser,htmlPlanches,profil,rendre,themeProfil} from './planches.mjs'
import {lireOpenDesign,composerOpenDesign} from './opendesign.mjs'
import {apercusOpenDesign} from './opendesign-rendu.mjs'

const id=z.string().uuid()
const source={surfaceId:z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/).optional(),adresse:z.string().max(2048).optional(),version:id.optional()}
export const demandeCharte=z.object({...source,fichiers:z.array(z.string()).min(1).max(4).optional()}).strict()
const mode=z.enum(['personnalise','libre'])
const paquetOpenDesign={manifest:z.string().max(48000).optional(),css:z.string().max(96000).optional(),design:z.string().min(1).max(96000)}
const mimes={manifest:'application/json',css:'text/css',design:'text/markdown'}
const somme=b=>createHash('sha256').update(b).digest('hex')
const texte=p=>[p.direction,p.invariants,p.composition].join('\n')
const design=(p,m)=>'# DESIGN.md\n\n'+p.nom+'\n'+texte(p)+'\n'+
  'Variables appliquées '+JSON.stringify(themeProfil(p,m))+'\n'+(m==='libre'?'Corps '+p.corps+' px, titre '+p.titre+' px.':'Conserve les polices et formes du catalogue.')
export function gestionChartes(o,operations={}){
  const dossier=join(o.dossierImages,'chartes')
  const attentes=new Map()
  const historique=()=>o.projet.chartes??[]
  const version=cle=>historique().find(c=>c.id===cle)
  const active=()=>o.theme.mode!=='officiel'&&version(o.theme.charte)
  const etat=()=>somme(JSON.stringify([o.projet.espace,o.projet.revision,o.projet.design,o.theme]))
  const verifier=revision=>{if(revision!==etat())throw Error('Le projet ou la charte a changé. Relancez l’aperçu.')}
  function fichier(b){
    mkdirSync(dossier,{recursive:true,mode:0o700})
    const cle=somme(b)
    try{writeFileSync(join(dossier,cle),b,{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
    return cle
  }
  function ouvrir(cle){
    if(!/^[a-f0-9]{64}$/.test(cle))throw Error('Référence invalide.')
    const b=readFileSync(join(dossier,cle))
    if(somme(b)!==cle)throw Error('Référence modifiée.')
    return b
  }
  function garder(d){
    for(const [k,v] of attentes)if(v.expire<Date.now())attentes.delete(k)
    if(attentes.size>=6)attentes.delete(attentes.keys().next().value)
    const jeton=randomUUID()
    attentes.set(jeton,{...d,expire:Date.now()+1800000})
    return jeton
  }
  function prendre(jeton){
    const d=attentes.get(jeton)
    if(!d||d.expire<Date.now())throw Error('Aperçu expiré. Relancez l’analyse.')
    verifier(d.revision)
    return d
  }
  let encours=0
  async function limite(f){
    if(encours>=2)throw Error('Deux analyses sont déjà en cours. Réessayez dans un instant.')
    encours++
    try{return await f()}finally{encours--}
  }
  async function extraire(args,modele){
    return limite(async()=>{
      const debut=Date.now(),revision=etat()
      if([args.version,args.surfaceId,args.adresse,args.fichiers].filter(Boolean).length!==1)throw Error('Choisissez une source unique.')
      const v=args.version&&version(args.version)
      if(args.version&&!v)throw Error('Version inconnue.')
      if(v?.opendesign)return preparerOpenDesign(lireSources(v),v.opendChoix)
      if(v)args={fichiers:v.sources.map(({mime,cle})=>'data:'+mime+';base64,'+ouvrir(cle).toString('base64'))}
      if(args.surfaceId)o.coeur.lire(args.surfaceId)
      let donnees
      try{donnees=await (operations.mesurer??mesurer)(args,o.capturer)}catch{throw Error('Source illisible ou interdite. Essayez une capture ou un fichier de 5 Mo maximum.')}
      const analyse=await analyser(donnees,modele)
      verifier(revision)
      const jeton=garder({revision,analyse,originaux:donnees.originaux})
      return {...analyse,jeton,duree:Date.now()-debut}
    })
  }
  function lireSources(v){
    return Object.fromEntries(v.sources.map(({mime,cle})=>[Object.keys(mimes).find(k=>mimes[k]===mime),ouvrir(cle).toString('utf8')]))
  }
  function preparerOpenDesign(fichiers,choix){
    const analyse=lireOpenDesign(fichiers)
    const global=o.theme.styles['*']
    for(const l of analyse.lignes)l.actuel=l.aspect==='dark'?(global?.dark?.[l.role]??(!global?.darkIndependant?global?.light?.[l.role]:undefined)):global?.light?.[l.role]
    const selection=choix?choix.filter(id=>analyse.lignes.some(l=>l.id===id)):analyse.lignes.filter(l=>!l.typographie).map(l=>l.id)
    const jeton=garder({revision:etat(),espace:o.projet.espace,opendesign:analyse,fichiers,selection,
      originaux:Object.entries(fichiers).map(([k,v])=>'data:'+mimes[k]+';base64,'+Buffer.from(v).toString('base64'))})
    return {opendesign:analyse,selection,jeton}
  }
  async function apercuOpenDesign({jeton,choix,surfaceId}){
    return limite(async()=>{
      const d=prendre(jeton)
      if(!d.opendesign)throw Error('Paquet OpenDesign requis.')
      if(o.theme.gabarit)throw Error('Quittez le gabarit dans Style avant d’importer une charte.')
      if(choix.some(id=>!d.opendesign.lignes.some(l=>l.id===id)))throw Error('Valeur inconnue dans la charte.')
      const resultat=composerOpenDesign(d.opendesign,choix,o.theme)
      const theme={...o.theme,mode:resultat.mode,styles:{...o.theme.styles,'*':resultat.global}}
      borner(theme)
      const surface=o.coeur.lire(surfaceId),versionSurface=o.coeur.versions(surfaceId).at(-1)?.numero
      const png=await (operations.apercusOpenDesign??apercusOpenDesign)(o,surface,theme)
      verifier(d.revision)
      if(versionSurface!==o.coeur.versions(surfaceId).at(-1)?.numero)throw Error('La page a changé. Relancez l’aperçu.')
      const validation=garder({...d,selection:choix,resultat,surfaceId,versionSurface,png:[png[1],png[3]]})
      return {images:png.map(b=>b.toString('base64')),corrections:resultat.corrections,validation}
    })
  }
  function appliquerOpenDesign(d){
    if(d.versionSurface!==o.coeur.versions(d.surfaceId).at(-1)?.numero)throw Error('La page a changé. Relancez l’aperçu.')
    const t=o.theme
    const v={id:randomUUID(),nom:d.opendesign.nom,date:Date.now(),mode:d.resultat.mode,
      opendesign:d.opendesign,opendChoix:d.selection,global:d.resultat.global,planches:d.png.map(fichier),
      sources:d.originaux.map(s=>({mime:s.slice(5,s.indexOf(';')),cle:fichier(Buffer.from(s.split(',')[1],'base64'))})),
      avant:{global:t.styles['*'],mode:t.mode,aspect:t.aspect,charte:t.charte,design:o.projet.design}}
    o.projet={...o.projet,chartes:[v,...historique()]}
    return poser(v)
  }
  function lire(){
    return {revision:etat(),active:active()?.id,versions:historique().map(({id,nom,date,mode})=>({id,nom,date,mode}))}
  }
  async function apercu({jeton,profil:p,mode:m}){
    return limite(async()=>{
      const d=prendre(jeton)
      if(wcagContrast(p.texte,p.fond)<4.5)throw Error('Contraste insuffisant. Modifiez le texte ou le fond.')
      const effectif=m==='libre'?p:{...p,...o.styleCatalogue}
      const html=htmlPlanches(effectif,m==='libre'?undefined:o.fontesCatalogue?.())
      const png=await (operations.rendre??rendre)(html)
      verifier(d.revision)
      return {html,images:png.map(b=>b.toString('base64')),validation:garder({...d,analyse:{...d.analyse,profil:p},png,profil:effectif,mode:m})}
    })
  }
  function appliquer({validation}){
    const d=prendre(validation)
    if(d.png?.length!==2||!d.png.every(b=>b.length))throw Error('Prévisualisez les deux planches avant de valider.')
    if(o.theme.gabarit)throw Error('Quittez le gabarit dans Style avant d’importer une charte.')
    if(d.opendesign)return appliquerOpenDesign(d)
    const {profil:p,mode:m}=d
    const sources=d.originaux.map(s=>({mime:s.slice(5,s.indexOf(';')),cle:fichier(Buffer.from(s.split(',')[1],'base64'))}))
    const v={id:randomUUID(),nom:p.nom,date:Date.now(),profil:p,edition:d.analyse.profil,mesures:d.analyse.mesures,css:d.analyse.css,mode:m,planches:d.png.map(fichier),sources,
      avant:{global:o.theme.styles['*'],mode:o.theme.mode,aspect:o.theme.aspect,charte:o.theme.charte,design:o.projet.design}}
    o.projet={...o.projet,chartes:[v,...historique()]}
    return poser(v)
  }
  function poser(v){
    const t=o.theme
    v.planches.forEach(ouvrir)
    const precedent=v.avant?.global
    const global=v.global??{light:themeProfil(v.profil,v.mode),dark:precedent?.dark??{},...precedent?.darkIndependant&&{darkIndependant:true}}
    const theme={...t,revision:t.revision+1,mode:v.mode,charte:v.id,aspect:v.opendesign?(t.aspect??'light'):'light',styles:{...t.styles,'*':global}}
    borner(theme)
    o.theme=theme
    o.projet={...o.projet,design:v.opendesign?'# Référence OpenDesign\n'+v.nom+'\nGuide documentaire de style (les valeurs validées priment) :\n'+v.opendesign.guide.slice(0,14000)+'\nVariables validées '+JSON.stringify(v.global):design(v.profil,v.mode)}
    return lire()
  }
  function restaurer({revision,version:cle}){
    verifier(revision)
    if(o.theme.gabarit)throw Error('Quittez d’abord le gabarit dans Style.')
    if(cle){
      const v=version(cle)
      if(!v)throw Error('Version inconnue.')
      return poser(v)
    }
    const avant=active()?.avant
    if(!avant)throw Error('Aucune charte à annuler.')
    const t=o.theme,styles={...t.styles}
    if(avant.global)styles['*']=avant.global
    else delete styles['*']
    o.theme={...t,styles,revision:t.revision+1,mode:avant.mode,aspect:avant.aspect,charte:avant.charte}
    o.projet={...o.projet,design:avant.design}
    return lire()
  }
  function enregistrer(outil){
    outil('extraire_charte',source,'Mesurer une URL HTTPS publique, une page du projet ou les sources d’une version enregistrée. Aucun changement de thème.',a=>extraire(a))
    outil('importer_opendesign',paquetOpenDesign,'Lire les trois fichiers d’une charte OpenDesign, sans modèle ni modification du projet.',a=>preparerOpenDesign(a))
    outil('rafraichir_opendesign',{jeton:id,choix:z.array(z.string()).max(120)},'Reprendre les mêmes sources après évolution du thème et garder les choix compatibles.',a=>{
      const d=attentes.get(a.jeton)
      if(!d?.opendesign||d.expire<Date.now()||d.espace!==o.projet.espace)throw Error('Source expirée. Redéposez les fichiers.')
      return preparerOpenDesign(d.fichiers,a.choix)
    })
    outil('previsualiser_opendesign',{jeton:id,choix:z.array(z.string()).max(120),surfaceId:z.string().max(81)},'Voir la page active avant et après les valeurs choisies, en clair et sombre.',apercuOpenDesign)
    outil('lire_charte',{},'Consulter la charte active et ses versions.',()=>({...lire(),profil:active()?.profil}))
    outil('editer_charte',{version:id},'Reprendre les réglages sans renvoyer les sources au modèle.',a=>{
      const v=version(a.version)
      if(!v)throw Error('Version inconnue.')
      if(v.opendesign)return preparerOpenDesign(lireSources(v),v.opendChoix)
      const p=v.edition??{...v.profil,...(v.mode==='libre'?{}:{police:'Inter'})}
      const analyse={profil:profil.parse(p),mesures:v.mesures??[],css:v.css}
      const originaux=v.sources.map(({mime,cle})=>'data:'+mime+';base64,'+ouvrir(cle).toString('base64'))
      return {...analyse,mode:v.mode,jeton:garder({revision:etat(),analyse,originaux})}
    })
    outil('previsualiser_charte',{jeton:id,profil,mode},'Produire les deux planches HTML et un identifiant de validation sans changer le projet.',apercu)
    outil('appliquer_charte',{validation:id},'Après validation explicite des deux planches, appliquer la charte au projet.',appliquer)
    outil('restaurer_charte',{revision:z.string(),version:id.optional()},'Restaurer une version ou annuler l’import actif.',restaurer)
    outil('lire_planche',{numero:z.number().int().min(1).max(2),version:id.optional()},'Lire un PNG de référence de charte.',a=>{
      const v=a.version?version(a.version):active()
      if(!v)throw Error('Charte absente.')
      return {content:[{type:'image',mimeType:'image/png',data:ouvrir(v.planches[a.numero-1]).toString('base64')}]}
    })
  }
  function contexte(surfaceId,exemple){
    const revision=etat(),v=active()
    if(o.theme.charte&&!v)throw Error('Charte active introuvable.')
    if(!v&&!o.referencesCatalogue)return
    let png
    try{png=v?v.planches.map(c=>ouvrir(c).toString('base64')):o.referencesCatalogue(exemple)}catch{}
    if(png?.length!==2||!png.every(Boolean))throw Error('Les deux planches validées sont requises. Restaurez la charte.')
    return {png,revision,importee:!!v,profil:v?.profil??o.projet.design,brief:o.projet.briefs?.[surfaceId]?.texte,verifier:()=>verifier(revision)}
  }
  return {extraire,enregistrer,contexte,verifier,etat}
}
