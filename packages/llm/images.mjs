import {lireImage,tailleMax} from '../chatbot/piece.mjs'

const tailles={paysage:'1344x768',portrait:'768x1344',carre:'512x512'}
async function limite(rep,max){
  if(!rep.ok)throw Error('Service d’images refusé, HTTP '+rep.status+'.')
  const lecteur=rep.body?.getReader()
  if(!lecteur)throw Error('Réponse image vide.')
  const blocs=[];let total=0
  try{
    while(true){
      const {done,value}=await lecteur.read();if(done)break
      total+=value.byteLength
      if(total>max){await lecteur.cancel();throw Error('Réponse image trop volumineuse.')}
      blocs.push(Buffer.from(value))
    }
    return Buffer.concat(blocs,total)
  }finally{lecteur.releaseLock()}
}
export async function demanderImage(config,description,format='carre'){
  const c={...config}
  if(!c.adresse||!c.modele)throw Error('Configurez la destination et le modèle d’images.')
  const rep=await fetch(c.adresse+'/images/generations',{method:'POST',headers:{...(c.cle?{Authorization:'Bearer '+c.cle}:{}),'Content-Type':'application/json'},
    redirect:'error',signal:AbortSignal.timeout(180000),body:JSON.stringify({model:c.modele,prompt:description,n:1,size:tailles[format]??tailles.carre})})
  const d=JSON.parse((await limite(rep,Math.ceil(tailleMax/3)*4+65536)).toString('utf8')).data?.[0]
  let octets
  if(typeof d?.b64_json==='string'){
    octets=Buffer.from(d.b64_json,'base64')
    if(octets.toString('base64')!==d.b64_json)throw Error('Image base64 invalide.')
  }else if(typeof d?.url==='string'){
    const u=new URL(d.url),origine=new URL(c.adresse).origin
    if(u.username||u.password||!(u.protocol==='https:'||u.protocol==='http:'&&u.origin===origine))throw Error('Adresse de récupération d’image invalide.')
    // Une URL de résultat est une ressource distincte. La clé du modèle ne lui est jamais transmise.
    octets=await limite(await fetch(u,{redirect:'error',signal:AbortSignal.timeout(60000)}),tailleMax)
  }
  if(!octets||octets.length>tailleMax)throw Error('Une image de 5 Mo au plus est attendue.')
  const signature=octets.subarray(0,12).toString('hex')
  const mime=signature.startsWith('89504e47')?'image/png':signature.startsWith('ffd8ff')?'image/jpeg':'image/webp'
  const data='data:'+mime+';base64,'+octets.toString('base64')
  if(!lireImage(data))throw Error('Image PNG, JPEG ou WebP invalide.')
  return {octets,mime,data,modele:c.modele}
}
