export function formulaireTranscription(audio,type,modele,format='diarized_json'){
  const f=new FormData()
  f.set('model',modele)
  f.set('language','fr')
  f.set('file',new Blob([audio],{type}),'prise.'+type.split('/')[1])
  f.set('response_format',format)
  return f
}

export const transcriptionConfiguree=c=>!!(c?.cle||c?.sansCle)

export async function transcrire(audio,type,connexion={}){
  if(!transcriptionConfiguree(connexion))throw Error('Aucune clé pour transcrire la voix.')
  const {adresse,modele,cle,format}=connexion
  const r=await fetch(adresse+'/audio/transcriptions',{
    method:'POST',headers:cle?{Authorization:'Bearer '+cle}:{},body:formulaireTranscription(audio,type,modele,format),redirect:'error',signal:AbortSignal.timeout(120000)})
  if(!r.ok)throw Error('La transcription refusée, HTTP '+r.status)
  const {text,segments}=await r.json()
  if(!Array.isArray(segments)||!segments.length)throw Error('Aucun segment horodaté.')
  return {texte:text,segments:segments.map(({text,start,end})=>{
    if(typeof text!=='string'||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<start)
      throw Error('Segment invalide.')
    return {texte:text.trim(),debut:Math.round(start*1000),fin:Math.round(end*1000)}
  })}
}
