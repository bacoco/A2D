import {z} from 'zod'

export const dimensions={
  rotation:z.number().min(-360).max(360).optional(),
  largeurPct:z.number().int().min(0).max(100).optional(),
  hauteurMin:z.number().int().min(0).max(10000).optional()
}

/** @param {{rotation?:number,largeurPct?:number,hauteurMin?:number}} p */
export function taille(p){
  return {
    rotate:p.rotation?p.rotation+'deg':undefined,
    width:p.largeurPct?p.largeurPct+'%':undefined,
    minHeight:p.hauteurMin?p.hauteurMin+'px':undefined
  }
}
