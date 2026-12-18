const officiel='https://albert.api.etalab.gouv.fr/v1'
const gemma='gemma-4-31b-it'

export function configuration(env){
  if(env.A2UI_SIMULATION==='1')return {simulation:true,adresse:'http://127.0.0.1:5188/v1',modele:'simulation',vision:env.A2UI_VISION==='1'}
  const adresse=(env.A2UI_BASE_URL??env.ALBERT_BASE_URL??officiel).replace(/\/+$/,'')
  const albert=adresse===officiel
  const modele=env.A2UI_MODEL??env.ALBERT_MODEL??(albert?gemma:undefined)
  const choix=env.A2UI_VISION??'auto'
  if(!modele||!['auto','0','1'].includes(choix))throw Error('Vérifiez A2UI_MODEL et A2UI_VISION.')
  verifierAdresseModele(adresse)
  return {adresse,modele,cle:albert?env.ALBERT_API_KEY:env.A2UI_API_KEY,
    vision:choix==='1'||choix==='auto'&&albert&&modele===gemma,albert}
}

export function verifierAdresseModele(adresse,{sansCleHttp=false}={}){
  let url
  try{url=new URL(adresse)}catch{throw Error('Adresse de modèle invalide.')}
  const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname)
  if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||(local||sansCleHttp)&&url.protocol==='http:'))
    throw Error('Adresse de modèle non sécurisée.')
}

// Les images passent par la connexion du chat, sauf adresse propre. Albert ne génère pas d'images : sans adresse, pas de rôle.
// Sans modèle choisi, le premier modèle d'images de la connexion est pris.
export function dessin(env){
  const chat=(env.A2UI_BASE_URL??env.ALBERT_BASE_URL??officiel).replace(/\/+$/,'')
  const adresse=(env.A2UI_IMAGES_BASE_URL??chat).replace(/\/+$/,'')
  if(adresse===officiel)return undefined
  const cle=env.A2UI_IMAGES_API_KEY??(adresse===chat?env.A2UI_API_KEY:undefined)
  verifierAdresseModele(adresse,{sansCleHttp:!cle})
  return {adresse,modele:env.A2UI_IMAGES_MODEL,cle}
}

// La transcription reste chez Albert par défaut, même quand le chat passe ailleurs.
// La clé du chat ne part que vers la même adresse que le chat ; la clé Albert, que vers Albert.
export function ecoute(env){
  const adresse=(env.A2UI_TRANSCRIPTION_BASE_URL||officiel).replace(/\/+$/,'')
  const chat=(env.A2UI_BASE_URL??env.ALBERT_BASE_URL??officiel).replace(/\/+$/,'')
  const albert=adresse===officiel
  const modele=env.A2UI_TRANSCRIPTION_MODEL||(albert?'whisper-large-v3':undefined)
  const format=env.A2UI_TRANSCRIPTION_FORMAT||'diarized_json'
  if(!modele)throw Error('Vérifiez A2UI_TRANSCRIPTION_MODEL.')
  if(!['diarized_json','verbose_json'].includes(format))throw Error('Vérifiez A2UI_TRANSCRIPTION_FORMAT.')
  verifierAdresseModele(adresse)
  return {adresse,modele,format,sansCle:!albert,cle:albert?env.ALBERT_API_KEY:env.A2UI_TRANSCRIPTION_API_KEY||(adresse===chat?env.A2UI_API_KEY:undefined)}
}

export function joindre(message,data,legende,mime='image/png'){
  if(typeof message.content==='string')message.content=[{type:'text',text:message.content}]
  message.content.push({type:'text',text:legende},{type:'image_url',image_url:{url:'data:'+mime+';base64,'+data}})
}

// Une image refusée ne doit pas faire rejouer une action MCP.
export async function demander(config,messages,options){
  const {adresse,modele,cle}=config
  const envoyer=()=>fetch(adresse+'/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(config.delai??90000),
    headers:{'Content-Type':'application/json',...(cle?{Authorization:'Bearer '+cle}:{})},
    body:JSON.stringify({model:modele,messages,stream:false,...options})})
  const r=await envoyer()
  const refus=/(?:not support|unsupported|not accept|not allowed|does not handle|incompatible|not enabled|non pris en charge|ne supporte pas)/
  const image=/\b(?:images?|image_url|vision|multimodal|image_input)\b/
  if(config.vision&&!config.imageRequise&&messages.some(m=>Array.isArray(m.content))&&[400,415,422].includes(r.status)){
    const erreur=(await r.text()).toLowerCase()
    if(!(/\btext.only\b/.test(erreur)||image.test(erreur)&&refus.test(erreur)))return r
    config.vision=false
    for(const m of messages)if(Array.isArray(m.content))m.content=m.content[0].text
    return envoyer()
  }
  return r
}

export function annotations(contexte){
  if(!contexte)return null
  return {selection:contexte.selection,remarques:contexte.remarques,
    annotations:contexte.dessins.filter(n=>n.version===contexte.version).map(({cibles,fil,version})=>({cibles,fil,version}))}
}
