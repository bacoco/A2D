import {adresse} from '../adresse'
import {useEffect,useState} from 'react'
export type Variables=Record<string,string>
export type Theme={mode:string,gabarit?:string,aspect?:string,revision:number,styles:Record<string,{light:Variables,dark:Variables}>}
export function useTheme(){
  const [theme,lire]=useState<Theme>()
  useEffect(()=>{
    const flux=new EventSource(adresse('/theme'))
    flux.onmessage=e=>lire(JSON.parse(e.data))
    return ()=>flux.close()
  },[])
  return theme
}
