import {z} from 'zod'
import {lireImage,maxReferences,referencesValides} from '../chatbot/piece.mjs'

// Les noms déjà attribués à des opérations sans modèle gardent leur contrat.
const alias={terminer_prise:'transcrire_prise',extraire_charte:'extraire_charte_ia'}
const descriptions={
  preparer_plan:'Rédiger avec le modèle un plan de pages et de liens à partir du brief ou du PRD. Vérifier le résultat avant valider_plan.',
  mettre_en_forme:'Recomposer et modifier une page avec le modèle de l’atelier. Lancer après validation du plan.',
  guider_page:'En mode Utiliser, désigner une commande de la page active sans cliquer. Fournir la version de lire_contexte et la révision de lire_projet.',
  proposer_variantes:'Démarrer trois compositions A, B et C sans modifier la page. Suivre le lot avec lire_variantes.',
  lire_variantes:'Consulter les états et identifiants des propositions d’un lot.',
  apercu_variante:'Lire la structure temporaire d’une proposition par son identifiant.',
  image_variante:'Voir le rendu PNG de la variante désignée par son identifiant.',
  relancer_variante:'Régénérer une proposition A, B ou C dans un lot.',
  combiner_variantes:'Créer une proposition M à partir de deux variantes disponibles, éventuellement sur une ligne donnée.',
  choisir_variante:'Appliquer la proposition choisie à la version comparée. Vérifier le choix avant cet appel.',
  extraire_charte:'Analyser avec le modèle une page, une URL, une version ou jusqu’à quatre images de référence. Aucun changement de thème.',
  apercu_audio:'Transcrire un fragment audio de la prise active sans la terminer.',
  terminer_prise:'Terminer la prise puis la transcrire via le service configuré. Remplace terminer_prise pour ce parcours.',
  interpreter_prise:'Interpréter une prise transcrite et proposer des changements avant application.',
  transcrire_guidage:'Transcrire une question audio en base64 pour guider_page.',
  generer_image:'Générer une illustration et enregistrer son fichier. Renvoie sa source sans modifier un composant.',
  proposer_image:'Produire un aperçu pour un emplacement existant sans modifier la page. Montrer le rendu avant decider_image.',
  decider_image:'Appliquer après accord ou rejeter une proposition d’illustration. Vérifie la version à l’application.',
  lire_destination_image:'Consulter la destination et le modèle d’illustration actifs, sans clé.',
  choisir_destination_image:'Changer le service d’illustration de cette session sur demande explicite. Aucune clé à fournir.',
  lire_modeles:'Lister les modèles disponibles par rôle. Peut interroger les fournisseurs configurés.',
  choisir_modele:'Choisir un modèle proposé par lire_modeles pour le rôle indiqué.',
  conversation:'Envoyer un message au chat de l’atelier. Peut modifier le projet. Pour un aperçu de bouton, fournir apercu=true et la sélection.'
}

export const references=z.array(z.object({numero:z.number().int().positive(),url:z.string()}).strict())
  .max(maxReferences).refine(referencesValides,'Images ou numéros invalides.')

export const conversation=z.object({
  surfaceId:z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,80}$/),demande:z.string().trim().min(1).max(6000),
  cible:z.string().max(81).optional(),image:z.boolean().optional(),apercu:z.boolean().optional(),
  contexteApercu:z.object({version:z.number().int(),revision:z.number().int(),espace:z.string()}).optional(),
  references:references.optional(),mode:z.enum(['texte','outils']).optional(),
  historique:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().max(6000)})).max(12).optional()
})

// Le serveur public et l’interface utilisent la même instance (lots, propositions, modèles).
// Aucune de ces commandes n’est réinjectée dans les outils du chat.
export function enregistrerActions(m,schemas,actions){
  for(const [nom,inputSchema] of Object.entries(schemas)){
    const description=descriptions[nom]
    if(!description)throw Error('Action non documentée : '+nom)
    m.registerTool(alias[nom]??nom,{inputSchema,description},async args=>{
      try{
        const resultat=await actions[nom](args)
        if(nom==='image_variante')return {content:[{type:'image',mimeType:'image/png',data:resultat.data}]}
        if(nom==='proposer_image'){
          const {image,...bilan}=resultat
          const {mime,data}=lireImage(image)
          return {content:[{type:'text',text:JSON.stringify(bilan)},{type:'image',mimeType:mime,data}]}
        }
        return {content:[{type:'text',text:JSON.stringify(resultat??null)}]}
      }catch(e){
        const message=e instanceof z.ZodError?'Arguments invalides.':e.message
        return {isError:true,content:[{type:'text',text:JSON.stringify({erreur:{message}})}]}
      }
    })
  }
}
