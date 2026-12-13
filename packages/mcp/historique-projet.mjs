import {randomUUID} from 'node:crypto'
import {z} from 'zod'

export function historiqueProjet(outil,o,lire,chaine){
  const {coeur}=o
  const revision=z.number().int().nonnegative()
  function verifier(r){
    if(r!==o.projet.revision)throw Error('Projet modifié. Relisez les pages.')
  }
  function capture(){
    return structuredClone({projet:o.projet,theme:o.theme,navigation:o.navigation,historique:coeur.exporter(),
      contextes:[...o.contextes],propositions:[...o.propositions].filter(([,p])=>!p.prise)})
  }
  function signature(){
    return JSON.stringify([o.theme?.revision,...coeur.surfaces().map(id=>[id,coeur.versions(id).at(-1)?.numero,o.contextes.get(id)?.dessins,o.contextes.get(id)?.remarques])])
  }
  function restaurer(s){
    const revision=o.projet.revision+1
    coeur.restaurer(s.historique)
    for(const nom of ['contextes','propositions']){
      o[nom].clear()
      for(const [k,v] of s[nom])o[nom].set(k,v)
    }
    o.theme={...s.theme,revision:(o.theme?.revision??0)+1}
    o.projet={...s.projet,revision,session:revision}
    o.navigation={...s.navigation,active:s.navigation?.active??coeur.surfaces()[0],mode:'Utiliser'}
  }
  function mutation(fn,sens='annuler'){
    const avant=capture()
    fn(avant)
    o.derniere={avant,sens,signature:signature()}
    return lire()
  }
  outil('historique_plan',{revision,sens:z.enum(['annuler','retablir'])},'Annuler ou rétablir en bloc le dernier plan intact.',a=>{
    verifier(a.revision)
    const d=o.derniere
    if(!d||d.sens!==a.sens||d.signature!==signature())throw Error('Le contenu a changé depuis ce plan.')
    return mutation(()=>restaurer(d.avant),a.sens==='annuler'?'retablir':'annuler')
  })
  outil('reinitialiser_projet',{revision,action:z.enum(['vider','nouveau','template','archive']),surfaceId:chaine.optional(),archive:z.string().optional(),confirmer:z.literal(true)},
    'Après confirmation, vider une page ou archiver le projet et ouvrir un projet vierge, le modèle ou une archive.',a=>{
      verifier(a.revision)
      if([...o.prises?.values()??[]].some(p=>p.blocs||p.envoi))throw Error('Terminez la dictée avant de réinitialiser.')
      const id=a.action==='vider'?a.surfaceId:coeur.surfaces()[0]
      if(!id)throw Error('Écran requis.')
      coeur.lire(id)
      const archive=o.archives?.find(x=>x.id===a.archive)
      if(a.action==='archive'&&!archive)throw Error('Archive introuvable.')
      return mutation(avant=>{
        if(a.action!=='vider'){
          o.archives=[{id:randomUUID(),date:new Date().toISOString(),avant},...o.archives??[]]
          if(a.action==='archive'){restaurer(archive.avant);return}
          coeur.restaurer({journal:[],retours:[]})
          o.contextes.clear()
          o.propositions.clear()
          o.theme={revision:o.theme.revision+1,mode:'officiel',aspect:'light',styles:{}}
          const modele=a.action==='template'
          coeur.appliquer('creer_surface',{surfaceId:id,composants:modele?o.template:o.nouvellePage({})})
          o.projet={revision:a.revision+1,session:a.revision+1,espace:randomUUID(),noms:[[id,modele?'Accueil':'Écran 1']],liens:[]}
        }else{
          const h=coeur.exporter()
          for(const k of ['journal','retours','suites'])h[k]=h[k].filter(([cle])=>cle!==id)
          coeur.restaurer(h)
          coeur.appliquer('creer_surface',{surfaceId:id,composants:o.nouvellePage({})})
          o.contextes.delete(id)
          for(const [k,p] of o.propositions)if(p.surfaceId===id)o.propositions.delete(k)
          o.projet={...o.projet,revision:a.revision+1,session:a.revision+1,liens:o.projet.liens.filter(l=>l.source!==id)}
          o.theme={...o.theme,revision:o.theme.revision+1,styles:Object.fromEntries(Object.entries(o.theme.styles).filter(([k])=>!k.startsWith(id+'/')))}
        }
        o.navigation={active:id,mode:'Utiliser',numeros:false,deplacement:false,multiple:false,forme:'Objet'}
      })
    })
  return {mutation,etat:()=>({
    session:o.projet.session??0,archives:(o.archives??[]).map(({id,date,avant})=>({id,date,total:avant.historique.journal.length})),
    annulable:o.derniere?.sens==='annuler'&&o.derniere.signature===signature(),
    retablissable:o.derniere?.sens==='retablir'&&o.derniere.signature===signature()
  })}
}
