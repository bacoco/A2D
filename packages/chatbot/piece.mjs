export const tailleMax=5*1024*1024
export const formats=['image/png','image/jpeg','image/webp']

export function lireImage(url){
  if(typeof url!=='string'||url.length>Math.ceil(tailleMax/3)*4+32)return
  const i=url.indexOf(',')
  const mime=formats.find(type=>url.slice(0,i)==='data:'+type+';base64')
  if(!mime)return
  const data=url.slice(i+1)
  const octets=Buffer.from(data,'base64')
  if(octets.length>tailleMax||octets.toString('base64')!==data)return
  const signature=octets.subarray(0,12).toString('hex')
  if(mime==='image/png'&&!signature.startsWith('89504e470d0a1a0a'))return
  if(mime==='image/jpeg'&&!signature.startsWith('ffd8ff'))return
  if(mime==='image/webp'&&!/^52494646.{8}57454250$/.test(signature))return
  return {data,mime}
}

// Keep the existing per-file limit and bound the whole JSON request.
export const maxReferences=4
export function referencesValides(references){
  return Array.isArray(references)&&references.length<=maxReferences&&
    references.every((p,i)=>p&&Object.keys(p).length===2&&Number.isSafeInteger(p.numero)&&
      p.numero>(references[i-1]?.numero??0)&&!!lireImage(p.url))
}

export function joindreReferences(message,references,joindre){
  for(const {numero,url} of references){
    const {data,mime}=lireImage(url)
    joindre(message,data,'Image '+numero+' — référence visuelle de l’utilisateur.',mime)
  }
}
