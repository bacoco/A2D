import {z} from 'zod'

export const dimensions={
  largeurPct:z.number().int().min(0).max(100).optional(),
  hauteurMin:z.number().int().min(0).max(10000).optional()
}

/** @param {{largeurPct?:number,hauteurMin?:number}} p */
export function taille(p){
  return {
    width:p.largeurPct?p.largeurPct+'%':undefined,
    minHeight:p.hauteurMin?p.hauteurMin+'px':undefined
  }
}
