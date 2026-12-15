// Même chemin à la construction, au lancement et dans les captures locales.
export function cheminBase(valeur='/'){
  if(!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(valeur))throw Error('A2UI_BASE_PATH attend / ou un chemin comme /forme/.')
  return valeur
}

export function originePublique(valeur){
  if(valeur===undefined)return
  const url=new URL(valeur)
  if(url.protocol!=='https:'||url.origin!==valeur)throw Error('A2UI_PUBLIC_ORIGIN attend une origine HTTPS sans chemin.')
  return url.origin
}
