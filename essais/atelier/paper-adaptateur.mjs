// Façade expérimentale côté client. Aucune écriture Paper en production.
// Les deux commandes sont mises en attente et traduites en une proposition indivisible.
import {z} from 'zod'

const texte=z.object({nodeId:z.string(),textContent:z.string()}).strict()
const style=z.object({nodeIds:z.array(z.string()).length(1),styles:z.object({borderRadius:z.string().regex(/^(?:0|[1-9]\d?)px$/)}).strict()}).strict()
const format=items=>({type:'object',required:['updates'],properties:{updates:{type:'array',minItems:1,maxItems:1,items:{type:'object',required:Object.keys(items),properties:items,additionalProperties:false}}},additionalProperties:false})

export function paper(lire,trace=[]){
  let selection
  const courant=id=>{
    if(!selection||id!==selection.cible)throw Error('Sélection inconnue.')
    return selection
  }
  const outils=[
    {name:'set_text_content',description:'Proposer le libellé du bouton. nodeId est la cible.',parameters:format({nodeId:{type:'string'},textContent:{type:'string'}})},
    {name:'update_styles',description:'Proposer le rayon du bouton en pixels. nodeIds contient la cible.',parameters:format({nodeIds:{type:'array',items:{type:'string'}},styles:{type:'object',properties:{borderRadius:{type:'string'}},required:['borderRadius'],additionalProperties:false}})}
  ]
  const lectures={
    async get_selection(){
      trace.push('get_selection')
      selection=await lire('lire_selection')
      return [{id:selection.cible,name:selection.avant.texte}]
    },
    get_computed_styles({nodeIds}){
      trace.push('get_computed_styles')
      if(nodeIds.length!==1)throw Error('Une seule cible.')
      const c=courant(nodeIds[0])
      return {styles:{[c.cible]:{borderRadius:c.avant.rayon}}}
    },
    get_screenshot({nodeId,scale=1,animationTime}){
      trace.push('get_screenshot')
      if(scale!==1||animationTime!==undefined)throw Error('Capture statique à taille réelle uniquement.')
      return courant(nodeId).avant.png
    }
  }
  return {...lectures,outils,
    async selection(){
      const [{id}]=await lectures.get_selection()
      const {styles}=lectures.get_computed_styles({nodeIds:[id]})
      const png=lectures.get_screenshot({nodeId:id})
      return {...selection,avant:{texte:selection.avant.texte,rayon:styles[id].borderRadius,png}}
    },
    async proposer(c,appels){
      courant(c.cible)
      const args={cible:c.cible}
      if(!appels.length||appels.length>2)throw Error('Lot non représentable.')
      for(const {name,arguments:chaine} of appels){
        trace.push(name)
        const entree=JSON.parse(chaine)
        if(name==='set_text_content'&&args.texte===undefined){
          const [a]=z.object({updates:z.array(texte).length(1)}).strict().parse(entree).updates
          courant(a.nodeId)
          args.texte=a.textContent
        }else if(name==='update_styles'&&args.rayon===undefined){
          const [a]=z.object({updates:z.array(style).length(1)}).strict().parse(entree).updates
          courant(a.nodeIds[0])
          args.rayon=parseInt(a.styles.borderRadius)
        }else throw Error('Opération incompatible ou répétée.')
      }
      return lire('proposer_retouche',args)
    }
  }
}
