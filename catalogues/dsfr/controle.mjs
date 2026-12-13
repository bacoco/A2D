export function controle({components}){
  const table=new Map(components.map(c=>[c.id,c]))
  for(const c of components){
    function verifier(ok,message){
      if(!ok) throw Object.assign(new Error(message),{erreur:{code:'VALIDATION_FAILED',message,composantId:c.id}})
    }
    if(c.id==='root') verifier(c.component==='Page','Page attendue à la racine')
    if(c.component==='ParametresAffichage'&&c.mode==='jourNuit')
      verifier(table.get('root').enfants.includes(c.id),'Le bouton jour/nuit se place à la racine de la page.')
    if(c.component==='ParametresAffichage'&&c.alignerAvec){
      const cible=table.get(c.alignerAvec)
      verifier(c.mode==='jourNuit'&&table.get('root').enfants.includes(c.alignerAvec)&&
        !['LiensEvitement','Entete','EnteteConnectee','NavigationPrincipale','PiedPage','ParametresAffichage'].includes(cible?.component),
        'Choisissez un élément du contenu principal directement sous la page.')
    }
    if(c.component==='Grille') verifier(c.enfants.reduce((s,id)=>s+table.get(id).largeur,0)===12,'La grille attend 12 unités')
    if(c.component==='Pagination') verifier(c.page<=c.nombre,'Page hors limites')
    if(c.component==='Curseur')verifier(c.min<c.max,'Bornes inversées')
    if(c.component==='IndicateurEtapes')verifier(c.etape<=c.total,'Étape hors limites')
    if(c.component==='ContenuMedias')verifier(/^\/[a-zA-Z0-9_/-]+\.(png|jpg|webp|svg)$/.test(c.source)&&!c.source.startsWith('//'),'Image locale attendue')
    for(const lien of [c.lien,...(c.liens??[]).map(l=>l.lien),...(Array.isArray(c.segments)?c.segments.map(s=>s.lien):[])]){
      if(lien!==undefined) verifier(/^(?:https?:\/\/|#|\/(?!\/))/.test(lien),'Lien non autorisé')
    }
  }
}
