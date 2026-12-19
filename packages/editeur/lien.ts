import type {Plan} from "./projet"

export function relier({revision,liens}:Plan,source:string,element:string,destination:string){
  const autres=liens.filter(l=>l.source!==source||l.element!==element)
  return {revision,pages:[],liens:destination?[...autres,{source,element,destination}]:autres}
}
