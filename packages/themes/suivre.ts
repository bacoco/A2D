import {adresse} from '../adresse'
import {useEffect,useState} from 'react'
export type Variables=Record<string,string>
export type Theme={mode:string,gabarit?:string,aspect?:string,revision:number,styles:Record<string,{light:Variables,dark:Variables,darkIndependant?:boolean}>}
export function useTheme(){
  const [theme,lire]=useState<Theme>()
  useEffect(()=>{
    const essai=new URLSearchParams(location.search).get('essai')
    const flux=new EventSource(adresse('/theme')+(essai?'?essai='+encodeURIComponent(essai):''))
    flux.onmessage=e=>lire(JSON.parse(e.data))
    return ()=>flux.close()
  },[])
  return theme
}
