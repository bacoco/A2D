import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

// Node conserve la priorité des variables déjà fournies par le lanceur ou le service.
const fichier=fileURLToPath(new URL('../.env',import.meta.url))
if(existsSync(fichier))process.loadEnvFile(fichier)
