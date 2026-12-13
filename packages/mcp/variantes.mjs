import {z} from 'zod'
export function variantes(outil,{coeur},chaine){
  const surface={surfaceId:chaine}
  const version=z.number().int().positive()
  outil('dupliquer_surface',{...surface,destination:chaine},'Créer une variante indépendante.',a=>{
    const s=coeur.lire(a.surfaceId)
    const r=coeur.appliquer('creer_surface',{surfaceId:a.destination,composants:s.components,donnees:s.dataModel})
    return {destination:a.destination,version:r.numero}
  })
  outil('copier_branche',{...surface,source:chaine,id:chaine,parent:chaine,version,versionSource:version},
    'Copier un sous-arbre en dernière position. Les liaisons de données utilisent le modèle de destination.',a=>{
      const numero=id=>coeur.versions(id).at(-1)?.numero
      if(a.version!==numero(a.surfaceId)||a.versionSource!==numero(a.source))throw Error('Écran périmé.')
      const destination=coeur.lire(a.surfaceId)
      const parent=destination.components.find(c=>c.id===a.parent)
      if(!parent?.enfants)throw Error('Choisir un conteneur.')
      const copie=coeur.lire(a.source,a.id).components
      const ids=new Set(destination.components.map(c=>c.id))
      const correspondance=new Map()
      for(const c of copie){
        let id=c.id,i=0
        while(ids.has(id))id=c.id.slice(0,70)+'_'+(++i)
        ids.add(id)
        correspondance.set(c.id,id)
      }
      for(const c of copie){
        c.id=correspondance.get(c.id)
        if(c.enfants)c.enfants=c.enfants.map(id=>correspondance.get(id))
      }
      parent.enfants.push(correspondance.get(a.id))
      return coeur.appliquer('modifier_composants',{surfaceId:a.surfaceId,composants:[parent,...copie]})
    })
}
