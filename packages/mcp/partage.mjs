import {z} from 'zod'
import {borner} from '../bornes.mjs'

export function partage(outil,options,chaine){
  const {coeur,contextes}=options
  const surface={surfaceId:chaine}
  const version=z.number().int().positive()
  const cibles=z.array(z.object({id:chaine,chemin:z.string().optional()}))
  const note=z.object({forme:z.enum(['Cercle','Rectangle','Lasso','Flèche','Dessin','Sélection','Objet']),
    points:z.array(z.array(z.number()).length(2)),cibles,fil:z.array(z.string()),version})
  function lire(surfaceId){
    const v=coeur.versions(surfaceId).at(-1)?.numero
    if(!v)throw Error('Écran absent')
    const ancien=contextes.get(surfaceId)
    const ids=new Set(coeur.lire(surfaceId).components.map(c=>c.id))
    const selection=(ancien?.selection??[]).filter(c=>ids.has(c.id)&&(ancien.version===v||!c.chemin))
    return {version:v,revision:ancien?.revision??0,selection,remarques:ancien?.remarques??{},dessins:ancien?.dessins??[]}
  }
  options.lireContexte=lire
  outil('lire_contexte',surface,'Lire la sélection et les annotations.',a=>{
    const contexte=lire(a.surfaceId)
    const [cible]=contexte.selection
    if(contexte.selection.length===1&&(!cible.chemin||cible.chemin.startsWith('dom/'))&&options.retouches){
      const element=coeur.lire(a.surfaceId).components.find(c=>c.id===cible.id)
      if(options.champRetouchable?.(element))contexte.cibleApercu=cible.id
    }
    return contexte
  })
  outil('enregistrer_contexte',{...surface,version,revision:z.number().int(),remarques:z.record(chaine,z.string()).optional(),selection:cibles.optional(),dessins:z.array(note).optional()},
    'Enregistrer la sélection ou les annotations après lecture de la révision.',a=>{
      const actuel=lire(a.surfaceId)
      if(a.version!==actuel.version||a.revision!==actuel.revision)throw Error('Contexte périmé, relire avant de modifier.')
      const suite=structuredClone({...actuel,...a,revision:a.revision+1})
      const ids=new Set(coeur.lire(a.surfaceId).components.map(c=>c.id))
      for(const c of [...suite.selection,...suite.dessins.filter(n=>n.version===a.version).flatMap(n=>n.cibles)])
        if(!ids.has(c.id))throw Error('Cible absente')
      for(const id of Object.keys(suite.remarques))if(!ids.has(id))delete suite.remarques[id]
      borner(suite)
      contextes.set(a.surfaceId,suite)
      return suite
    })
}
