import {readFile} from 'node:fs/promises'

// Seuls les noms signés par Vite permettent une longue mise en cache.
const signe=/^assets\/[\w.-]+-[\w-]{8,}\.(?:js|css|woff2?|svg|webp|png|jpg)$/
export async function statique(fichier,accepte=''){
  const chemin='dist/'+fichier
  const entetes={}
  if(signe.test(fichier)){
    entetes['Cache-Control']='private, max-age=31536000, immutable'
    if(/\.(js|css)$/.test(fichier)){
      entetes.Vary='Accept-Encoding'
      const poids=new Map(accepte.toLowerCase().split(',').map(p=>{
        const [type,q]=p.trim().split(/\s*;\s*q\s*=\s*/)
        return [type,Number(q??1)]
      }))
      const qualite=type=>poids.get(type)??poids.get('*')??0
      for(const type of ['br','gzip'].sort((a,b)=>qualite(b)-qualite(a))){
        if(!(qualite(type)>0))continue
        try{
          const donnees=await readFile(chemin+(type==='br'?'.br':'.gz'))
          return {donnees,entetes:{...entetes,'Content-Encoding':type}}
        }catch(e){if(e.code!=='ENOENT')throw e}
      }
    }
  }else if(fichier==='index.html')entetes['Cache-Control']='no-store'
  return {donnees:await readFile(chemin),entetes}
}
