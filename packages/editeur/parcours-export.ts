export type RepereParcours={page:string,nomPage:string,composant:string,nom:string,revision:number,version:number|null}
export type EtapeParcours=RepereParcours&{id:number,action:'controle'|'navigation'|'externe',destination?:string,nomDestination?:string,legende:string,image?:string,attente?:boolean}
export type GuideParcours={format:'shape-parcours/v1',projet:string,session?:number,titre:string,date:string,etapes:EtapeParcours[]}

const echapper=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
export function legendeParcours(e:EtapeParcours){
  const action=e.action==='externe'?'Ouvrir un lien externe':e.action==='navigation'?'Cliquer':'Utiliser'
  return `${e.nomPage} — ${action} « ${e.nom} »${e.nomDestination?' → '+e.nomDestination:''}`
}
export function exporterGuide(guide:GuideParcours){
  // Le HTML contient uniquement les informations sélectionnées et les images embarquées.
  const lignes=guide.etapes.map((e,i)=>`<section><h2>${i+1}. ${echapper(e.legende)}</h2><p>${echapper(e.page+'/'+e.composant)} · révision ${e.revision} · version ${e.version??'inconnue'}${e.destination?' · arrivée '+echapper(e.destination):''}</p>${e.image&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(e.image)?`<img alt="Capture illustrant cette étape" src="${e.image}">`:'<p>Capture absente.</p>'}</section>`).join('\n')
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${echapper(guide.titre)}</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 24px;color:#242525}h1{font-size:2rem}section{border-top:1px solid #ccc;padding:22px 0}img{max-width:100%;height:auto;border:1px solid #ddd}p{color:#555}</style><main><h1>${echapper(guide.titre)}</h1><p>${echapper(guide.date)} · ${guide.etapes.length} étapes</p>${lignes}</main></html>`
}
export function telechargerParcours(nom:string,contenu:string,type:string){
  const url=URL.createObjectURL(new Blob([contenu],{type}))
  const a=document.createElement('a');a.href=url;a.download=nom;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
