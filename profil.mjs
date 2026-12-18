import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

export function profil(dossier){
  return createHash('sha256').update(JSON.stringify([
    process.cwd(),dossier?resolve(dossier):null,process.env.A2UI_SIMULATION==='1',
    process.env.ALBERT_BASE_URL,process.env.ALBERT_MODEL,process.env.A2UI_BASE_URL,process.env.A2UI_MODEL,process.env.A2UI_VISION,
    process.env.A2UI_TRANSCRIPTION_BASE_URL,process.env.A2UI_TRANSCRIPTION_MODEL,process.env.A2UI_TRANSCRIPTION_FORMAT,
    process.env.A2UI_IMAGES_BASE_URL,process.env.A2UI_IMAGES_MODEL,
    process.env.A2UI_BASE_PATH??'/',process.env.A2UI_PUBLIC_ORIGIN,process.env.A2UI_EXPORT_DIR,process.env.A2UI_EXPORT_URL
  ])).digest('hex')
}
