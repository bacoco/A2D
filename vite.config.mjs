import './packages/env.mjs'
import {cheminBase} from './packages/base.mjs'

export default ({mode})=>({
  publicDir:'catalogues/dsfr/public',
  ...(mode==='lecteur-autonome'?{
    base:'./',publicDir:false,
    build:{outDir:'dist/lecteur-autonome',assetsInlineLimit:100000000,cssCodeSplit:false,rollupOptions:{input:'lecteur.html',output:{inlineDynamicImports:true}}}
  }:mode==='lecteur'?{
    base:'./',
    build:{outDir:'dist/lecteur',rollupOptions:{input:'lecteur.html'}}
  }:{base:cheminBase(process.env.A2UI_BASE_PATH)})
})
