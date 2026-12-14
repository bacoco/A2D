import {z} from 'zod'

// Partie déterministe de la dictée : rapprocher gestes et phrases, et le format des opérations proposées.
export function associer(p){
  const gestes=p.evenements.filter(e=>e.type==='click'&&e.cible||e.type==='dessin'||['dragstart','drop'].includes(e.type))
  return p.transcription.segments.map(s=>{
    const candidats=gestes.filter(e=>e.ms>=s.debut&&e.ms<=s.fin)
    if(!candidats.length){
      const vus=new Set()
      for(const e of p.evenements){
        if(e.type!=='pointermove'||e.ms<s.debut||e.ms>s.fin||!e.cible?.id||vus.has(e.cible.id))continue
        vus.add(e.cible.id)
        candidats.push(e)
      }
      if(!candidats.length){
        // Le pointeur peut être resté immobile pendant la phrase.
        const dernier=p.evenements.findLast(e=>e.ms<s.debut&&['pointermove','sortie','scroll','resize'].includes(e.type))
        if(dernier?.type==='pointermove'&&dernier.cible?.id&&!p.pauses?.some(([a])=>a>=dernier.instant))
          candidats.push(dernier)
      }
    }
    return {...s,candidats:candidats.map(({ms,type,cible,dessin,version})=>({ms,type,cible,version,cibles:dessin?.cibles})),
      question:candidats.length===1&&(candidats[0].cible||candidats[0].dessin?.cibles?.length===1)?'Confirmer la cible et la consigne.':'Préciser les cibles et la consigne.'}
  })
}

export const changement=z.discriminatedUnion('operation',[
  z.object({operation:z.literal('ajouter_composant'),component:z.string(),parent:z.string().default('root'),position:z.number().int().nonnegative().optional(),proprietes:z.record(z.unknown()).default({})}),
  z.object({operation:z.literal('retoucher'),id:z.string(),proprietes:z.record(z.unknown())}),
  z.object({operation:z.literal('placer'),id:z.string(),repere:z.string(),cote:z.enum(['avant','apres','gauche','droite'])}),
  z.object({operation:z.literal('repartir'),id:z.string(),largeur:z.number().int().min(0).max(12)}),
  z.object({operation:z.literal('retirer_composant'),id:z.string()}),
  z.object({operation:z.literal('deplacer_composant'),id:z.string(),parent:z.string(),position:z.number().int().nonnegative()})
])
