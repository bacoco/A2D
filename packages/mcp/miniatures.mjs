import {PNG} from 'pngjs'

// Les noms des images sont des empreintes. Garder les petits rendus en mémoire
// évite de relire le fichier d’origine à chaque retour au canevas.
export function miniatures(){
  const cache=new Map()
  let file=Promise.resolve()
  return async(nom,lire)=>{
    if(cache.has(nom))return cache.get(nom)
    const calcul=file.then(async()=>{
      const octets=await lire()
      if(!octets||octets.length<32||octets.length>16777216)return
      const w=octets.readUInt32BE(16),h=octets.readUInt32BE(20)
      if(!w||!h||w*h>8000000||Math.max(w,h)<=240)return
      const image=await new Promise((ok,refus)=>new PNG().parse(octets,(e,r)=>e?refus(e):ok(r)))
      const facteur=Math.max(w,h)/240
      const sortie=new PNG({width:Math.max(1,Math.floor(w/facteur)),height:Math.max(1,Math.floor(h/facteur))})
      for(let y=0;y<sortie.height;y++)for(let x=0;x<sortie.width;x++){
        const debut=4*(Math.floor((y+.5)*facteur)*w+Math.floor((x+.5)*facteur))
        image.data.copy(sortie.data,4*(y*sortie.width+x),debut,debut+4)
      }
      return PNG.sync.write(sortie)
    }).catch(()=>undefined)
    file=calcul.then(()=>{})
    if(cache.size>=64)cache.delete(cache.keys().next().value)
    cache.set(nom,calcul)
    const resultat=await calcul
    if(!resultat)cache.delete(nom)
    return resultat
  }
}
