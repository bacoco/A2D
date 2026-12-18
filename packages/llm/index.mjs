import {conversation,enregistrerActions} from './outils.mjs'
import {demanderImage} from './images.mjs'
import {verifierAdresseModele} from './modele.mjs'
import {randomUUID} from 'node:crypto'
import {guiderPage} from './guidage.mjs'
import {demandeApercu} from '../chatbot/apercu.mjs'
import {apercuBouton,refusRetouche} from './retouche.mjs'
import {essaiChat} from './essai-chat.mjs'
import {demandeCharte} from '../charte/service.mjs'
import {rendusTemporaires} from './rendu.mjs'
import {variantes,demandesVariantes} from './variantes.mjs'
import {z} from 'zod'
import {agent} from './agent.mjs'
import {interpreter} from './interpreter.mjs'
import {preparerPlan} from './plan.mjs'
import {mettreEnForme} from './forme.mjs'
import {formulaireTranscription,transcriptionConfiguree,transcrire as transcrireAlbert} from './transcrire.mjs'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const chaine=z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/)
const session={surfaceId:chaine,prise:z.string().uuid()}
const schemas={
  ...demandesVariantes,
  extraire_charte:demandeCharte,
  apercu_audio:z.object({...session,data:z.string().max(180000)}),
  terminer_prise:z.object({...session,debut:z.number().optional(),fin:z.number(),pauses:z.array(z.array(z.number()).length(2)).optional()}),
  interpreter_prise:z.object({...session,consigne:z.string().max(6000).default(''),
    discussion:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().max(6000)})).max(12).optional()}),
  preparer_plan:z.object({surfaceId:chaine,prd:z.boolean().optional(),demande:z.string().trim().min(1).max(60000)}),
  mettre_en_forme:z.object({surfaceId:chaine,rang:z.number().int().min(1).optional(),total:z.number().int().min(1).optional()}),
  lire_modeles:z.object({}),
  guider_page:z.object({surfaceId:chaine,version:z.number().int().positive(),revision:z.number().int().nonnegative(),question:z.string().trim().min(1).max(1000)}),
  transcrire_guidage:z.object({data:z.string().max(180000),type:z.enum(['audio/webm','audio/mp4','audio/ogg'])}),
  generer_image:z.object({description:z.string().trim().min(1).max(2000),format:z.enum(['paysage','portrait','carre']).optional()}),
  lire_destination_image:z.object({}),
  choisir_destination_image:z.object({adresse:z.string().max(2048),modele:z.string().trim().min(1).max(200)}),
  proposer_image:z.object({surfaceId:chaine,id:chaine,description:z.string().trim().min(1).max(2000),format:z.enum(['paysage','portrait','carre']).optional(),alternative:z.string().trim().min(1).max(500)}),
  decider_image:z.object({proposition:z.string().uuid(),decision:z.enum(['appliquer','rejeter'])}),
  choisir_modele:z.object({role:z.enum(['chat','transcription','image']),modele:z.string().min(1).max(200)})
}
const texte=o=>({type:'text',text:JSON.stringify(o)})

/**
 * Le module LLM : un client du MCP comme un autre. Il appelle le modèle (et la transcription), puis lit et agit
 * uniquement par les outils MCP. Le point d’entrée public peut déléguer au module, le client interne ne le peut pas.
 */
// La liste vient de GET /models de la connexion du rôle. Ne sont proposés que les modèles qui servent ce rôle :
// d'après leur mode ou leur type quand le serveur les donne. Pour la voix, vérifier aussi le contrat de transcription utilisé par Shape.
const types={chat:['text-generation','image-text-to-text'],transcription:['automatic-speech-recognition'],image:['text-to-image']}
const silence=(()=>{const b=Buffer.alloc(44+8000);b.write('RIFF',0);b.writeUInt32LE(36+8000,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(8000,40);return b})()
function essayer(role,c,id){
  const {adresse,cle,format}=c
  const headers=cle?{Authorization:'Bearer '+cle}:{}
  const signal=AbortSignal.timeout(30000)
  if(role==='chat')return fetch(adresse+'/chat/completions',{method:'POST',headers:{...headers,'Content-Type':'application/json'},redirect:'error',signal,
    body:JSON.stringify({model:id,messages:[{role:'user',content:'ok'}],max_tokens:1})}).then(r=>r.ok,()=>false)
  if(!transcriptionConfiguree(c))return Promise.resolve(false)
  return fetch(adresse+'/audio/transcriptions',{method:'POST',headers,body:formulaireTranscription(silence,'audio/wav',id,format),redirect:'error',signal})
    .then(async r=>{
      if(!r.ok)return false
      const {text,segments}=await r.json()
      // Une prise silencieuse est valide avec zéro segment.
      return typeof text==='string'&&Array.isArray(segments)
    }).catch(()=>false)
}
const voixVerifiees=new WeakMap()
async function essayerVoix(c,id){
  let cache=voixVerifiees.get(c)
  if(!cache){cache=new Map();voixVerifiees.set(c,cache)}
  const cle=id+' '+(c.format??'diarized_json')
  if((cache.get(cle)??0)>Date.now())return true
  const valide=await essayer('transcription',c,id)
  if(valide)cache.set(cle,Date.now()+10000)
  return valide
}
async function filtrerEssais(role,c,ids){
  const garde=await Promise.all(ids.map(id=>role==='transcription'?essayerVoix(c,id):essayer(role,c,id)))
  return ids.filter((_,i)=>garde[i]).sort()
}
const essais=new Map(),outils=new Map()
// Le chat pilote la page par des outils : un modèle qui n'en appelle aucun n'y sert pas. LiteLLM ne le dit pas (supports_function_calling vaut false partout), d'où un essai par modèle, gardé en mémoire.
function appelleOutils(c,id){
  const cle=c.adresse+' '+id
  if(!outils.has(cle))outils.set(cle,fetch(c.adresse+'/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
    headers:{'Content-Type':'application/json',...(c.cle?{Authorization:'Bearer '+c.cle}:{})},
    body:JSON.stringify({model:id,max_tokens:300,messages:[{role:'user',content:'Appelle l’outil noter avec la valeur 1.'}],
      tools:[{type:'function',function:{name:'noter',description:'Noter une valeur.',parameters:{type:'object',properties:{valeur:{type:'integer'}},required:['valeur']}}}]})})
    .then(async r=>r.ok&&(await r.json()).choices?.[0]?.message?.tool_calls?.length>0,()=>{outils.delete(cle);return false}))
  return outils.get(cle)
}
async function proposes(role,c){
  if(role==='transcription'&&!transcriptionConfiguree(c))throw Error('Aucune clé pour transcrire la voix.')
  const liste=await candidats(role,c)
  if(role==='transcription'&&!liste.length)throw Error('Aucun modèle de transcription compatible et disponible.')
  if(role!=='chat')return liste
  const garde=await Promise.all(liste.map(id=>appelleOutils(c,id)))
  return liste.filter((_,i)=>garde[i])
}
async function candidats(role,c){
  const r=await fetch(c.adresse+'/models',{headers:c.cle?{Authorization:'Bearer '+c.cle}:{},redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error('Liste des modèles indisponible, HTTP '+r.status+'.')
  const modeles=(await r.json()).data.filter(m=>typeof m?.id==='string')
  // LiteLLM donne le mode de chaque modèle par /model_group/info, à côté de /v1.
  const headers=c.cle?{Authorization:'Bearer '+c.cle}:{}
  const info=await fetch(c.adresse.replace(/\/v1$/,'')+'/model_group/info',{headers,redirect:'error',signal:AbortSignal.timeout(10000)})
    .then(r=>r.ok?r.json():undefined,()=>undefined)
  if(Array.isArray(info?.data)&&info.data.some(m=>typeof m?.mode==='string')){
    const mode={chat:'chat',transcription:'audio_transcription',image:'image_generation'}[role]
    const ids=info.data.filter(m=>m.mode===mode&&modeles.some(x=>x.id===m.model_group)).map(m=>m.model_group).sort()
    return role==='transcription'?filtrerEssais(role,c,ids):ids
  }
  if(modeles.every(m=>typeof m.type==='string')){
    const ids=modeles.filter(m=>types[role].includes(m.type)).map(m=>m.id).sort()
    return role==='transcription'?filtrerEssais(role,c,ids):ids
  }
  // Un essai de génération d'image coûterait trop : sans type connu, aucun modèle d'images n'est proposé.
  if(role==='image')return []
  const ids=modeles.map(m=>m.id)
  if(role==='transcription')return filtrerEssais(role,c,ids)
  const cle=role+' '+c.adresse
  if(!essais.has(cle))essais.set(cle,filtrerEssais(role,c,ids))
  return essais.get(cle)
}

export async function llm(client,modele,{atelier,chartes,preparation,capturer,consigneRefonte,preparerRefonte,communs,ecoute,image,dossierImages,commandeCatalogue,transcrire=transcrireAlbert,reglages}={}){
  // Le choix fait dans Réglages survit au redémarrage. Il ne contient aucune clé : adresses et clés restent dans l'environnement.
  if(chartes&&modele&&!modele.simulation)modele.charte=(...args)=>{
    const reference=chartes.contexte(...args)
    if(modele.vision||reference?.importee)return reference
  }
  const roles={chat:modele?.simulation?undefined:modele,transcription:ecoute,image}
  if(reglages&&existsSync(reglages))for(const [role,{modele:nom}={}] of Object.entries(JSON.parse(readFileSync(reglages,'utf8'))))
    if(roles[role]&&typeof nom==='string')roles[role].modele=nom
  async function lire(name,args={}){
    const r=await client.callTool({name,arguments:args})
    if(r.isError){
      let message
      // L'élément en cause accompagne le message : sans lui, le modèle ne peut pas corriger sa page.
      try{const e=JSON.parse(r.content[0].text).erreur;message=e?.message&&e.message+(typeof e.composantId==='string'?' (élément '+e.composantId+')':'')}catch{}
      throw Error(message??'Outil MCP indisponible.')
    }
    return JSON.parse(r.content[0].text)
  }
  const doc=JSON.parse((await client.readResource({uri:'a2ui://catalogue'})).contents[0].text)
  // Rôle Dessiner : l'image générée est rangée par ajouter_image, et seule son adresse revient au modèle.
  async function produire(description,format){
    const c=roles.image
    if(!c)throw Error('Aucune connexion d’images configurée.')
    c.modele??=(await proposes('image',c))[0]
    if(!c.modele)throw Error('Aucun modèle d’images sur cette connexion.')
    return demanderImage(c,description,format)
  }
  async function fichierImage(octets,agir){
    if(dossierImages)await mkdir(dossierImages,{recursive:true,mode:0o700})
    const dossier=await mkdtemp(join(dossierImages??tmpdir(),'shape-dessin-'))
    try{const chemin=join(dossier,'image');await writeFile(chemin,octets);return await agir(chemin)}
    finally{await rm(dossier,{recursive:true,force:true})}
  }
  async function generer({description,format='carre'}){
    const image=await produire(description,format)
    return {...await fichierImage(image.octets,chemin=>lire('ajouter_image',{chemin})),modele:image.modele}
  }
  const imagesEnAttente=new Map()
  const destinationImage=()=>roles.image?{adresse:roles.image.adresse,modele:roles.image.modele??''}:null
  const imageInitiale=image&&{...image}
  const rendus=rendusTemporaires(capturer)
  const comparateur=variantes({lire,client,modele,preparation,capturer})
  const actions={
    extraire_charte:a=>chartes.extraire(a,modele),
    ...comparateur,
    apercu_variante:a=>rendus.lire(a.id)??comparateur.apercu_variante(a),
    async apercu_audio({surfaceId,prise,data}){
      const p=await lire('lire_prise',{surfaceId})
      if(p.prise!==prise||!p.active)throw Error('Prise terminée.')
      const {texte}=await transcrire(Buffer.from(data,'base64'),p.type,ecoute)
      return {texte}
    },
    async terminer_prise(a){
      const {audio,type}=await lire('terminer_prise',a)
      const {texte,segments}=await transcrire(Buffer.from(audio,'base64'),type,ecoute)
      return lire('enregistrer_transcription',{surfaceId:a.surfaceId,prise:a.prise,texte,segments})
    },
    generer_image:a=>generer(a),
    lire_destination_image:destinationImage,
    async choisir_destination_image({adresse,modele:nom}){
      adresse=adresse.replace(/\/+$/,'')
      const cle=adresse===imageInitiale?.adresse?imageInitiale.cle:undefined
      verifierAdresseModele(adresse,{sansCleHttp:!cle})
      // Une clé de configuration est liée à l'adresse d'origine, jamais au nouveau fournisseur choisi.
      const nouvelleConnexion=!roles.image
      roles.image={adresse,modele:nom,cle}
      if(nouvelleConnexion)direct=await agent(client,modele,commandeCatalogue,generer)
      return destinationImage()
    },
    async proposer_image(a){
      const projet=await lire('lire_projet'),contexte=await lire('lire_contexte',{surfaceId:a.surfaceId})
      const c=(await lire('lire_surface',{surfaceId:a.surfaceId,id:a.id})).components[0]
      if(!c||!Object.hasOwn(c,'source')||!Object.hasOwn(c,'alternative'))throw Error('Sélectionnez un emplacement d’illustration.')
      const image=await produire(a.description,a.format)
      for(const [k,v] of imagesEnAttente)if(v.expire<Date.now())imagesEnAttente.delete(k)
      if(imagesEnAttente.size>=6)imagesEnAttente.delete(imagesEnAttente.keys().next().value)
      const proposition=randomUUID()
      imagesEnAttente.set(proposition,{octets:image.octets,expire:Date.now()+1800000,espace:projet.espace??'',surfaceId:a.surfaceId,id:a.id,version:contexte.version,alternative:a.alternative})
      return {proposition,image:image.data,modele:image.modele}
    },
    async decider_image({proposition,decision}){
      const p=imagesEnAttente.get(proposition)
      if(decision==='rejeter'){imagesEnAttente.delete(proposition);return {applique:false}}
      if(!p||p.expire<Date.now())throw Error('Proposition expirée. Générez une nouvelle illustration.')
      const r=await fichierImage(p.octets,chemin=>lire('appliquer_image_proposee',{chemin,espace:p.espace,surfaceId:p.surfaceId,id:p.id,version:p.version,alternative:p.alternative}))
      imagesEnAttente.delete(proposition);return {...r,applique:true}
    },
    guider_page:a=>guiderPage(lire,modele,a),
    async transcrire_guidage(a){const {texte}=await transcrire(Buffer.from(a.data,'base64'),a.type,ecoute);return {texte}},
    async lire_modeles(){
      return Object.fromEntries(await Promise.all(Object.entries(roles).filter(([,c])=>c).map(async([role,c])=>{
        const modeles=await proposes(role,c).catch(e=>({erreur:e.message}))
        if(!c.modele&&Array.isArray(modeles))c.modele=modeles[0]
        return [role,{modele:c.modele??'',adresse:c.adresse,modeles}]
      })))
    },
    async choisir_modele({role,modele:nom}){
      const c=roles[role]
      if(!c)throw Error('Ce rôle n’est pas configuré.')
      if(!(await proposes(role,c)).includes(nom))throw Error('Ce modèle ne sert pas ce rôle sur cette connexion.')
      c.modele=nom
      // Chaque demande recopie la configuration au moment où elle part : le changement vaut dès la suivante.
      if(reglages)writeFileSync(reglages,JSON.stringify(Object.fromEntries(Object.entries(roles).filter(([,c])=>c).map(([r,c])=>[r,{modele:c.modele}]))),{mode:0o600})
      return {role,modele:nom}
    },
    interpreter_prise:a=>interpreter(lire,client,doc,modele,commandeCatalogue,a),
    preparer_plan:a=>preparerPlan(lire,modele,a),
    mettre_en_forme:a=>mettreEnForme(lire,modele,doc,roles.image?generer:undefined,a,{consigneRefonte,preparerRefonte,communs,verifier:rendus.verifier})
  }
  let direct=await agent(client,modele,commandeCatalogue,image?generer:undefined)
  return {
    enregistrer(m){
      enregistrerActions(m,{...schemas,conversation},{...actions,conversation:a=>this.conversation(a)})
    },
    themeEssai:rendus.theme,
    async conversation(a){
      // Ne jamais réessayer un aperçu par la voie ordinaire, qui peut publier.
      const refus=texte=>({modifie:false,bilan:[],texte})
      if(typeof a?.demande!=='string'||a.demande.length>6000||!a.demande.trim())return refus('Demande vide ou trop longue.')
      if(a.apercu!==undefined&&typeof a.apercu!=='boolean')return refus('Commande de prévisualisation invalide.')
      if(a.apercu||demandeApercu(a.demande)){
        if(!atelier?.retouches||!modele?.vision)return refus('Aperçu indisponible. Utilisez un modèle avec vision.')
        try{
          const page=a.surfaceId
          const contexte=atelier.coeur.surfaces().includes(page)?atelier.lireContexte(page):undefined
          const selection=contexte?.selection
          if(selection?.length!==1||!atelier.champRetouchable(atelier.coeur.lire(page).components.find(c=>c.id===selection[0].id)))
            return refus('Sélectionnez un seul bouton dans Édition pour afficher son aperçu.')
          const attendu=a.contexteApercu
          if(attendu&&(attendu.version!==contexte.version||attendu.revision!==contexte.revision||
            attendu.espace!==(atelier.projet.espace??'')||a.cible!==selection[0].id))throw Error('Sélection périmée.')
          return await apercuBouton(lire,modele,a)
        }catch(e){return refus(refusRetouche(e))}
      }
      if(!atelier||!modele?.charte||!modele.vision)return direct(a)
      try{return await essaiChat(atelier,modele,rendus,commandeCatalogue,roles.image?generer:undefined,a)}
      catch{return {modifie:false,bilan:[],texte:'Impossible de valider la retouche. Le projet est conservé. Vérifiez la page, la sélection et la charte puis réessayez.'}}
    },
    get etat(){return {albert:transcriptionConfiguree(ecoute),modele:modele?.modele,vision:modele?.vision}},
    // Même forme de réponse qu'un outil MCP, pour que la télécommande lise les deux de la même façon.
    async appeler({name,arguments:args}){
      try{
        if(!Object.hasOwn(actions,name))throw Error('Action LLM inconnue.')
        return {content:[texte(await actions[name](schemas[name].parse(args??{})))]}
      }catch(e){
        return {isError:true,content:[texte({erreur:{message:e instanceof z.ZodError?'Arguments invalides.':e.message}})]}
      }
    }
  }
}
