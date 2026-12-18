import './packages/env.mjs'
import {cheminBase} from './packages/base.mjs'

export default ({mode})=>({
  publicDir:'catalogues/dsfr/public',
  ...(mode==='lecteur'?{
    base:'./',
    build:{outDir:'dist/lecteur',rollupOptions:{input:'lecteur.html'}}
  }:{base:cheminBase(process.env.A2UI_BASE_PATH)})
})
