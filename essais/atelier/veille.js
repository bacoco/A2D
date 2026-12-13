// Ce scénario simule une permission déjà accordée et une ouverture lente.
navigator.permissions.query=async()=>({state:'granted'})
window.ouvertures=0
window.depart=[]
window.arrets=0
navigator.mediaDevices.getUserMedia=async()=>{
  ouvertures++
  await new Promise(r=>setTimeout(r,700))
  return window.flux=new AudioContext().createMediaStreamDestination().stream
}
const debut=MediaRecorder.prototype.start,fin=MediaRecorder.prototype.stop
MediaRecorder.prototype.start=function(...args){
  const retour=debut.apply(this,args)
  depart.push(performance.now()-window.touche)
  return retour
}
MediaRecorder.prototype.stop=function(){arrets++;return fin.call(this)}
document.addEventListener('keydown',()=>window.touche=performance.now(),true)
const envoyer=window.fetch
window.fetch=async(...args)=>{
  if(args[1]?.body?.includes('demarrer_prise'))await new Promise(r=>setTimeout(r,550))
  return envoyer(...args)
}
