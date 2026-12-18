import {randomUUID} from 'node:crypto'
import {ResourceTemplate} from '@modelcontextprotocol/sdk/server/mcp.js'
import {z} from 'zod'

// Les requêtes HTTP ouvrent chacune une session MCP. Conserver les liens sur l’atelier.
export function exportsMcp(m,outil,options){
  const cible={espace:z.string(),revision:z.number().int().nonnegative()}
  if(options.exportation){
    outil('etat_export',{},'Consulter la destination de publication configurée ou son erreur.',()=>options.exportation.etat())
    outil('publier_maquette',{...cible,confirmer:z.literal(true)},
      'Publier un instantané à la destination configurée, uniquement sur demande explicite. Utiliser espace et revision de lire_projet.',
      a=>options.exportation.publier(a))
  }
  if(!options.exporterAutonome)return
  const fichiers=options.exportsMcp??=new Map()
  m.registerResource('maquette-autonome',new ResourceTemplate('shape://exports/{id}',{list:undefined}),
    {mimeType:'text/html'},async(uri,{id})=>{
      const f=fichiers.get(id)
      if(!f||f.expiration<=Date.now())throw Error('Export expiré. Relancez exporter_autonome.')
      return {contents:[{uri:uri.href,mimeType:'text/html',text:f.html}]}
    })
  outil('exporter_autonome',cible,
    'Générer le HTML hors ligne de la révision de lire_projet. Lire le lien avec resources/read sous 10 minutes. Aucune publication.',
    async a=>{
      const html=await options.exporterAutonome(a)
      const id=randomUUID(),uri='shape://exports/'+id
      const taille=Buffer.byteLength(html)
      if(fichiers.size>=3)fichiers.delete(fichiers.keys().next().value)
      fichiers.set(id,{html,expiration:Date.now()+600000})
      setTimeout(()=>fichiers.delete(id),600000).unref()
      return {content:[
        {type:'text',text:JSON.stringify({uri,taille})},
        {type:'resource_link',name:'maquette-shape.html',uri,mimeType:'text/html',size:taille}
      ]}
    })
}
