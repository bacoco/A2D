export async function transcrire(audio,type,cle){
  if(!cle)throw Error('Accès à Albert indisponible.')
  const f=new FormData()
  f.set('model','whisper-large-v3')
  f.set('language','fr')
  f.set('file',new Blob([audio],{type}),'prise.'+type.split('/')[1])
  f.set('response_format','diarized_json')
  const r=await fetch('https://albert.api.etalab.gouv.fr/v1/audio/transcriptions',{
    method:'POST',headers:{Authorization:'Bearer '+cle},body:f,redirect:'error',signal:AbortSignal.timeout(120000)})
  if(!r.ok)throw Error('La transcription refusée, HTTP '+r.status)
  const {text,segments}=await r.json()
  if(!Array.isArray(segments)||!segments.length)throw Error('Aucun segment horodaté.')
  return {texte:text,segments:segments.map(({text,start,end})=>{
    if(typeof text!=='string'||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<start)
      throw Error('Segment invalide.')
    return {texte:text.trim(),debut:Math.round(start*1000),fin:Math.round(end*1000)}
  })}
}
