import {z} from 'zod'
import {agent} from './agent.mjs'
import {interpreter} from './interpreter.mjs'
import {preparerPlan} from './plan.mjs'
import {transcrire as transcrireAlbert} from './transcrire.mjs'

const chaine=z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/)
const session={surfaceId:chaine,prise:z.string().uuid()}
const schemas={
  apercu_audio:z.object({...session,data:z.string().max(180000)}),
  terminer_prise:z.object({...session,debut:z.number().optional(),fin:z.number(),pauses:z.array(z.array(z.number()).length(2)).optional()}),
  interpreter_prise:z.object({...session,consigne:z.string().max(6000).default(''),
    discussion:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().max(6000)})).max(12).optional()}),
  preparer_plan:z.object({surfaceId:chaine,prd:z.boolean().optional(),demande:z.string().trim().min(1).max(60000)})
}
const texte=o=>({type:'text',text:JSON.stringify(o)})

/**
 * Le module LLM : un client du MCP comme un autre. Il appelle le modèle (et la transcription), puis lit et agit
 * uniquement par les outils MCP. Le MCP, lui, n'appelle jamais de modèle.
 */
export async function llm(client,modele,{ecoute,commandeCatalogue,transcrire=transcrireAlbert}={}){
  async function lire(name,args={}){
    const r=await client.callTool({name,arguments:args})
    if(r.isError){
      let message
      try{message=JSON.parse(r.content[0].text).erreur?.message}catch{}
      throw Error(message??'Outil MCP indisponible.')
    }
    return JSON.parse(r.content[0].text)
  }
  const doc=JSON.parse((await client.readResource({uri:'a2ui://catalogue'})).contents[0].text)
  const actions={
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
    interpreter_prise:a=>interpreter(lire,client,doc,modele,commandeCatalogue,a),
    preparer_plan:a=>preparerPlan(lire,modele,a)
  }
  return {
    conversation:await agent(client,modele,commandeCatalogue),
    etat:{albert:!!ecoute?.cle,modele:modele?.modele,vision:modele?.vision},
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
