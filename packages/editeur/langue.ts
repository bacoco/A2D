export const english=new URLSearchParams(location.search).get('lang')==='en'
export const tr=(fr:string,en:string)=>english?en:fr
