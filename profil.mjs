import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

export function profil(dossier){
  return createHash('sha256').update(JSON.stringify([
    process.cwd(),dossier?resolve(dossier):null,process.env.A2UI_SIMULATION==='1',
    process.env.ALBERT_BASE_URL,process.env.ALBERT_MODEL,process.env.A2UI_BASE_URL,process.env.A2UI_MODEL,process.env.A2UI_VISION
  ])).digest('hex')
}
