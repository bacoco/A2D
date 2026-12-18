import {randomUUID} from 'node:crypto'
import {z} from 'zod'

// Une commande vise une seule fenêtre. Les captures restent dans l’onglet.
export function connecterEnregistrement(options,res){
  const fenetre=randomUUID()
  const vues=options.enregistreurs??=new Map()
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
  const envoyer=data=>res.write('data: '+JSON.stringify(data)+'\n\n')
  const vue={envoyer}
  vues.set(fenetre,vue)
  envoyer({fenetre})
  res.on('close',()=>{
    vues.delete(fenetre)
    vue.attente?.fin({erreur:'Fenêtre fermée.'})
  })
}

export function enregistrement(outil,options,local){
  const vues=options.enregistreurs??=new Map()
  if(local){
    outil('confirmer_enregistrement',{fenetre:z.string().uuid(),id:z.string().uuid(),erreur:z.string().optional(),resultat:z.unknown()},
      'Réponse de la maquette à une commande de parcours.',a=>{
        const attente=vues.get(a.fenetre)?.attente
        if(attente?.id!==a.id)return {recu:false}
        attente.fin(a)
        return {recu:true}
      },true)
    return
  }
  outil('etat_enregistrement',{},'Lister les fenêtres Maquette ouvertes. Pour lire la prise, demander lire à commander_enregistrement.',
    ()=>({fenetres:[...vues.keys()]}))
  outil('commander_enregistrement',{
    fenetre:z.string().uuid().optional(),
    action:z.enum(['commencer','pause','reprendre','terminer','lire','renommer','legender','retirer','exporter_html','exporter_json','fermer']),
    etape:z.number().int().positive().optional(),texte:z.string().trim().min(1).max(500).optional(),
    debut:z.number().int().nonnegative().optional()
  },'Piloter un parcours démarré par MCP dans la maquette ouverte en mode Utiliser. Préciser fenetre si plusieurs. lire renvoie 20 étapes à partir de debut (0 par défaut). legender et retirer ciblent un identifiant etape. Les exports sont téléchargés dans le navigateur.',a=>{
    if(!a.fenetre&&vues.size>1)throw Error('Plusieurs fenêtres. Indiquez une fenêtre de etat_enregistrement.')
    const v=a.fenetre?vues.get(a.fenetre):vues.values().next().value
    if(!v)throw Error('Ouvrez une fenêtre Maquette en mode duo.')
    if(v.attente)throw Error('Commande précédente en cours.')
    const id=randomUUID()
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>v.attente.fin({erreur:'Maquette sans réponse.'}),5000)
      v.attente={id,fin:({erreur,resultat})=>{
        clearTimeout(timer)
        delete v.attente
        if(erreur)reject(Error(erreur))
        else resolve(resultat)
      }}
      v.envoyer({...a,id})
    })
  })
}
