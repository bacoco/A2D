// Les projets conservent leurs chemins locaux, indépendamment du point de montage.
const prefixe=(import.meta.env?.BASE_URL??'/').slice(0,-1)
const ressources:Record<string,string>=typeof document==='undefined'?{}:JSON.parse(document.getElementById('shape-ressources')?.textContent??'{}')
export const adresse=(chemin:string)=>Object.hasOwn(ressources,chemin)?ressources[chemin]:prefixe+chemin
export const canalLocal=(nom:string)=>nom+prefixe
