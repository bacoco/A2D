// Les projets conservent leurs chemins locaux, indépendamment du point de montage.
const prefixe=(import.meta.env?.BASE_URL??'/').slice(0,-1)
export const adresse=(chemin:string)=>prefixe+chemin
export const canalLocal=(nom:string)=>nom+prefixe
