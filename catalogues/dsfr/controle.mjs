export function controle({components}){
  const table=new Map(components.map(c=>[c.id,c]))
  for(const c of components){
    function verifier(ok,message){
      if(!ok) throw Object.assign(new Error(message),{erreur:{code:'VALIDATION_FAILED',message,composantId:c.id}})
    }
    if(c.id==='root') verifier(c.component==='Page','Page attendue à la racine')
    if(c.component==='Grille') verifier(c.enfants.reduce((s,id)=>s+table.get(id).largeur,0)===12,'La grille attend 12 unités')
    if(c.component==='Pagination') verifier(c.page<=c.nombre,'Page hors limites')
    for(const lien of [c.lien,...(Array.isArray(c.segments)?c.segments.map(s=>s.lien):[])]){
      if(lien!==undefined) verifier(/^(?:https?:\/\/|#|\/(?!\/))/.test(lien),'Lien non autorisé')
    }
  }
}
