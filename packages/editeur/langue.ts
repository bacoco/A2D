export const english=new URLSearchParams(location.search).get('lang')==='en'
export const tr=(fr:string,en:string)=>english?en:fr
export function intitule(fr:string,en:string){
  const texte=tr(fr,en)
  return texte.charAt(0).toLocaleUpperCase()+texte.slice(1)
}
