import {appeler} from '../rendu/direct'

export function encoder(octets:Uint8Array){
  return btoa(Array.from(octets,x=>String.fromCharCode(x)).join(''))
}

// Chaque extrait doit avoir son propre en-tête audio. L’enregistreur principal
// conserve la prise entière, seule utilisée pour dater et appliquer les demandes.
export function apercuAudio(flux:MediaStream,type:string,ref:{surfaceId:string,prise:string},dire:(texte:string)=>void){
  let actif=true,rec:MediaRecorder|undefined,timer:number|undefined
  let suite=Promise.resolve()
  function commencer(){
    const extrait=new MediaRecorder(flux,{mimeType:type,audioBitsPerSecond:64000})
    rec=extrait
    extrait.ondataavailable=({data})=>{
      if(!actif||!data.size)return
      suite=suite.then(async()=>{
        if(!actif)return
        const base64=encoder(new Uint8Array(await data.arrayBuffer()))
        const r=await appeler('apercu_audio',{...ref,data:base64})
        if(actif)dire(r.texte)
      }).catch(()=>{if(actif)dire('Aperçu indisponible. La prise continue.')})
    }
    extrait.start()
    timer=window.setTimeout(()=>{if(actif&&extrait.state==='recording'){extrait.stop();commencer()}},4000)
  }
  function suspendre(){
    clearTimeout(timer)
    if(rec?.state==='recording')rec.stop()
  }
  commencer()
  return {suspendre,commencer,fermer(){actif=false;suspendre()}}
}
