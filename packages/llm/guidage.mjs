import {demander} from './modele.mjs'

const normaliser=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export async function guiderPage(lire,modele,{surfaceId,version,revision,question}){
  const verifier=async()=>{
    const p=await lire('lire_projet'),c=await lire('lire_contexte',{surfaceId})
    if(p.active!==surfaceId||p.revision!==revision||c.version!==version||(p.mode??'Utiliser')!=='Utiliser')throw Error('La page a changé. Demandez de nouveau de l’aide.')
    return p
  }
  const projet=await verifier()
  const parcours=(await lire('lire_parcours')).filter(l=>l.source===surfaceId&&(projet.pages.some(p=>p.id===l.destination)||l.destination==='@retour'||/^https?:\/\//i.test(l.destination??'')))
  const options=parcours.map(l=>({id:l.element,nom:l.nom,destination:projet.pages.find(p=>p.id===l.destination)?.nom??(l.destination==='@retour'?'Écran précédent':'lien externe')}))
  const phrase=normaliser(question)
  const directs=options.filter(c=>normaliser(c.nom).length>=3&&(' '+phrase+' ').includes(' '+normaliser(c.nom)+' '))
  let choisi=directs.length===1?directs[0]:undefined
  if(!choisi&&modele&&!modele.simulation&&options.length){
    try{
      const rep=await demander({...modele,delai:10000},[{role:'system',content:'Tu désignes uniquement un élément de la liste de commandes disponibles dans la page affichée. Sélectionne un identifiant si la question est claire. Si elle est ambiguë ou hors liste, réponds avec id null. Réponds uniquement en JSON {"id":"identifiant"} ou {"id":null}. Aucune action, écriture ou explication.'},{role:'user',content:JSON.stringify({question,options})}],{response_format:{type:'json_object'},max_tokens:100})
      if(rep.ok){const texte=(await rep.json()).choices?.[0]?.message?.content;const id=JSON.parse(texte).id;choisi=options.find(o=>o.id===id)}
    }catch{}
  }
  await verifier()
  return {surfaceId,version,revision,options,cible:choisi}
}
