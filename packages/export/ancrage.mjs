import {createHash} from 'node:crypto'

export function origineHistorique(versions){
  const premier=versions?.[0],dernier=versions?.at(-1)
  return dernier?.origine??(premier&&'ancien-'+createHash('sha256').update(JSON.stringify([premier.numero,premier.etat.surfaceId,premier.etat.components])).digest('hex'))
}

export function ancrage(surface,version,origine,liens,id){
  const c=surface.components.find(e=>e.id===id)
  if(!c)return
  const parent=surface.components.find(e=>e.enfants?.includes(id))
  const libelle=[c.libelle,c.titre,c.texte].find(v=>typeof v==='string')??c.component
  const nom=libelle.slice(0,160)
  const destination=liens.find(l=>l.source===surface.surfaceId&&l.element===id)?.destination??c.lien??null
  const empreinte=createHash('sha256').update(JSON.stringify([c.component,libelle,c.action?.event?.name??null,destination])).digest('hex')
  return {page:surface.surfaceId,composant:id,version,origine,nom,type:c.component,empreinte,position:{parent:parent?.id??null,rang:parent?.enfants.indexOf(id)??0}}
}
