import {A2uiGenerator,CatalogConfig,DirectJsonFormatFactory,readRendererCapabilities} from '@a2ui/agent'
import {Catalog} from '@a2ui/web_core'
import {borner} from '../bornes.mjs'

const officiel='https://albert.api.etalab.gouv.fr/v1'
const permis=new Set('lister_composants decrire_composant valider creer_surface lire_surface retoucher modifier_composants deplacer_composant modifier_donnees retirer_composant annuler versions lire_contexte'.split(' '))
export async function agent(client,{adresse=officiel,modele='gpt-oss-120b',cle,simulation=false}={}){
  const outils=(await client.listTools()).tools.filter(t=>permis.has(t.name))
  const ressource=async uri=>(await client.readResource({uri})).contents[0]
  const doc=JSON.parse((await ressource('a2ui://catalogue')).text)
  const config=new CatalogConfig(Catalog.fromJson(doc))
  const capacites=readRendererCapabilities({a2uiRendererCapabilities:{'1.0':{supportedCatalogIds:[doc.catalogId]}}})
  const direct=new A2uiGenerator([config]).createProcessor(capacites,new DirectJsonFormatFactory())
  const contrats=Object.fromEntries(Object.entries(doc.components).map(([k,v])=>[k,v.allOf.at(-1).properties]))
  const origine=new URL(adresse)
  if(origine.protocol!=='https:'&&origine.hostname!=='127.0.0.1')throw Error('Adresse non sécurisée')
  return async ({demande,cible,image,mode='outils',surfaceId='ecran',historique=[]})=>{
    const bilan=[]
    async function lire(name){
      const r=await client.callTool({name,arguments:{surfaceId}})
      if(r.isError)throw Error('Lecture MCP impossible')
      return JSON.parse(r.content[0].text)
    }
    const numero=async()=>(await lire('versions')).at(-1)?.numero??0
    const depart=await numero()
    const reponse=async texte=>({texte,bilan,simulation,modele,version:await numero(),modifie:bilan.some(b=>b.numero>depart)})
    if(!simulation&&!cle)return reponse('Accès au modèle non configuré sur le serveur.')
    if(typeof demande!=='string'||!demande.trim()||demande.length>6000)return reponse('Demande vide ou trop longue.')
    const existant=depart>0
    const etat=existant?await lire('lire_surface'):null
    const contexte=existant?await lire('lire_contexte'):null
    if(!cible&&contexte?.selection.length===1)cible=contexte.selection[0].id
    const selection=cible?etat?.components.find(c=>c.id===cible):null
    if(cible&&!selection)return reponse('Sélection périmée.')
    const liste=structuredClone(outils).filter(t=>cible?t.name==='retoucher':existant?t.name!=='creer_surface':
      ['creer_surface','decrire_composant','valider','lister_composants'].includes(t.name))
    for(const t of liste){
      delete t.inputSchema.properties.surfaceId
      t.inputSchema.required=t.inputSchema.required?.filter(k=>k!=='surfaceId')
    }
    const texte=mode==='texte'&&!cible
    const consigne=texte?direct.promptSnippet:
      'Utilise les outils pour réaliser la demande. Les composants sont à plat avec id, component et propriétés, enfants par id. '+
      'La surface est gérée par le serveur. Pour créer, appelle obligatoirement creer_surface avec composants, un tableau JSON. Pour corriger une propriété utilise retoucher. Réponds brièvement en français. '+
      doc.instructions+' Contrats '+JSON.stringify(contrats)
    const messages=[{role:'system',content:consigne+' Surface '+surfaceId+'. État actuel '+JSON.stringify(selection??etat)+' Contexte utilisateur '+JSON.stringify(contexte&&{
      selection:contexte.selection,remarques:contexte.remarques,annotations:contexte.dessins.map(({cibles,fil,version})=>({cibles,fil,version}))
    })}]
    if(!cible)for(const h of historique.slice(-6))messages.push({role:h.role==='user'?'user':'assistant',content:String(h.content).slice(0,6000)})
    const contenu=[{type:'text',text:demande}]
    if(image&&!cible)contenu.push({type:'image_url',image_url:{url:'data:image/png;base64,'+(await ressource('a2ui://images/planche')).blob}})
    messages.push({role:'user',content:contenu.length===1?demande:contenu})
    async function appliquer(name,args){
      if(!liste.some(t=>t.name===name)||cible&&args.id!==cible)
        return 'Seul le périmètre demandé est accessible.'
      borner(args)
      const r=await client.callTool({name,arguments:{...args,surfaceId,...(cible?{cible}:{})}})
      const resultat=r.content[0].text
      bilan.push({name,refus:!!r.isError,detail:r.isError?resultat.slice(0,350):undefined,...(r.content[1]?.type==='resource'?JSON.parse(resultat):{})})
      return resultat
    }
    try{
      for(let tour=0;tour<6;tour++){
        if(bilan.filter(b=>b.refus).length>=2)return reponse('Correction non aboutie.')
        const rep=await fetch(adresse+'/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
          headers:{'Content-Type':'application/json',...(cle?{Authorization:'Bearer '+cle}:{})},
          body:JSON.stringify({model:modele,messages,stream:false,...(texte?{}:{tool_choice:'auto',
            tools:liste.map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.inputSchema}}))})})})
        if(!rep.ok)return reponse('Le modèle a répondu HTTP '+rep.status+'.')
        const message=(await rep.json()).choices[0].message
        borner(message)
        if(texte){
          const state=direct.createState()
          if(etat)state.commit([{version:'1.0',createSurface:etat}])
          const parties=direct.parseResponse(message.content,{state})
          for(const m of parties.flatMap(p=>p.a2ui??[])){
            const a=m.createSurface??m.updateComponents??m.updateDataModel
            if(!a||a.surfaceId!==surfaceId)throw Error()
            const op=m.createSurface?'creer_surface':m.updateComponents?'modifier_composants':'modifier_donnees'
            if(m.updateDataModel&&a.path!=='/')return reponse('Seul le remplacement des données à la racine est pris en charge.')
            await appliquer(op,{composants:a.components,donnees:a.dataModel??a.value})
          }
          return reponse(parties.map(p=>p.text).filter(Boolean).join(' ')||'Réponse A2UI analysée.')
        }
        if(!message.tool_calls?.length)return reponse(message.content||'Fin de la réponse.')
        if(message.tool_calls.length>8)return reponse('Lot de plus de huit appels refusé en entier.')
        messages.push({role:'assistant',content:message.content??'',tool_calls:message.tool_calls})
        for(const appel of message.tool_calls){
          let resultat
          try{resultat=await appliquer(appel.function.name,JSON.parse(appel.function.arguments))}
          catch{bilan.push({name:appel.function.name,refus:true});resultat='Arguments invalides.'}
          messages.push({role:'tool',tool_call_id:appel.id,content:resultat})
        }
      }
      return reponse('Limite de six tours atteinte.')
    }catch{return reponse('Réponse indisponible ou format invalide.')}
  }
}
