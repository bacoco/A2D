export function exige(ok,message,composantId){
  if(!ok) throw Object.assign(new Error(message),{erreur:{code:'INTEGRITY_ERROR',message,composantId}})
}
export function borner(obj,n=0){
  if(!n) exige(Buffer.byteLength(JSON.stringify(obj))<=262144,'Limite de 256 Kio')
  if(!obj||typeof obj!=='object') return
  exige(n<32 && Object.keys(obj).length<=512,'Structure trop grande')
  for(const [k,v] of Object.entries(obj)){
    exige(!['__proto__','constructor','prototype'].includes(k),'Clé interdite')
    borner(v,n+1)
  }
}
