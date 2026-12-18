import {brotliCompressSync,constants,gzipSync} from 'node:zlib'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import './packages/env.mjs'
import {cheminBase} from './packages/base.mjs'

// Le serveur choisit une représentation déjà compressée sans recompresser à chaque ouverture.
const compresser={
  name:'shape-compression',
  apply:'build',
  // Vite réécrit encore les imports dynamiques pendant generateBundle.
  async writeBundle({dir},bundle){
    for(const nom of Object.keys(bundle)){
      if(!/^assets\/.+\.(?:js|css)$/.test(nom))continue
      const chemin=join(dir,nom)
      const corps=await readFile(chemin)
      const br=brotliCompressSync(corps,{params:{[constants.BROTLI_PARAM_QUALITY]:6}})
      await writeFile(chemin+'.br',br)
      await writeFile(chemin+'.gz',gzipSync(corps))
    }
  }
}

export default ({mode})=>({
  publicDir:'catalogues/dsfr/public',
  ...(mode==='lecteur-autonome'?{
    base:'./',publicDir:false,
    build:{outDir:'dist/lecteur-autonome',assetsInlineLimit:100000000,cssCodeSplit:false,rollupOptions:{input:'lecteur.html',output:{inlineDynamicImports:true}}}
  }:mode==='lecteur'?{
    base:'./',
    build:{outDir:'dist/lecteur',rollupOptions:{input:'lecteur.html'}}
  }:{base:cheminBase(process.env.A2UI_BASE_PATH),plugins:[compresser]})
})
