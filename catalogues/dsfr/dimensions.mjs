import {z} from 'zod'

export const dimensions={
  rotation:z.number().min(-360).max(360).optional(),
  largeurPct:z.number().int().min(0).max(100).optional(),
  hauteurMin:z.number().int().min(0).max(10000).optional(),
  ombre:z.enum(['aucune','legere','moyenne','forte']).optional().describe('Ombre portée sous le bloc : legere, moyenne ou forte pour un effet de relief.')
}

const ombres={legere:'0 2px 8px rgb(0 0 0 / .12)',moyenne:'0 10px 28px rgb(0 0 0 / .18)',forte:'0 24px 60px rgb(0 0 0 / .28), 0 6px 16px rgb(0 0 0 / .16)'}
/** @param {{rotation?:number,largeurPct?:number,hauteurMin?:number,ombre?:string}} p */
export function taille(p){
  return {
    rotate:p.rotation?p.rotation+'deg':undefined,
    width:p.largeurPct?p.largeurPct+'%':undefined,
    minHeight:p.hauteurMin?p.hauteurMin+'px':undefined,
    boxShadow:p.ombre?ombres[p.ombre]:undefined
  }
}
