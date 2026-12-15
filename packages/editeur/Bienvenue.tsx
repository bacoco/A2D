import {useEffect,useRef,useState} from 'react'
import type {Projet} from './projet'
import {Signature} from './Icone'
import {nouvelleEsquisse} from './Pages'
import {diffuser,useCanal} from './canal'
import {appeler} from '../rendu/direct'

// À chaque lancement de l'atelier, l'aperçu s'ouvre sur cet écran : il dit comment dessiner, parler ou écrire une page.
// Le projet reste intact derrière ; l'écran ne revient qu'au lancement suivant du serveur.
const cle='shape-bienvenue'
export function Bienvenue({projet}:{projet:Projet}){
  const {demarrage,pages,active}=projet.etat
  const [vu,voir]=useState(()=>localStorage.getItem(cle))
  const [envoi,patienter]=useState(false)
  const [confirmation,confirmer]=useState(false)
  const premier=useRef<HTMLButtonElement>(null)
  const ouvert=!!demarrage&&vu!==String(demarrage)
  const fermer=()=>{localStorage.setItem(cle,String(demarrage));voir(String(demarrage))}
  useCanal(m=>{if(ouvert&&m.type==='dessiner')fermer()})
  useEffect(()=>{
    if(!ouvert)return
    premier.current?.focus()
    const touche=(e:KeyboardEvent)=>{if(e.key==='Escape')fermer()}
    window.addEventListener('keydown',touche)
    return ()=>window.removeEventListener('keydown',touche)
  },[ouvert])
  if(!ouvert)return null
  const nom=pages.find(p=>p.id===active)?.nom
  async function esquisser(){
    patienter(true)
    try{
      await nouvelleEsquisse(projet,'',page=>diffuser({type:'esquisse',page}))
      fermer()
    }catch(e){projet.dire(String(e))}finally{patienter(false)}
  }
  // Repartir de zéro : le projet actuel part dans les archives, restaurable depuis Pages.
  async function recommencer(){
    patienter(true)
    try{
      await appeler('reinitialiser_projet',{revision:projet.etat.revision,action:'nouveau',surfaceId:active,confirmer:true})
      await projet.piloter()
      fermer()
    }catch(e){projet.dire(String(e))}finally{patienter(false);confirmer(false)}
  }
  return <div className="bienvenue" role="dialog" aria-modal="true" aria-labelledby="bienvenue-titre">
    <div className="bienvenue-carte">
      <div className="bienvenue-texte">
        <p className="bienvenue-marque"><Signature/><b>Shape</b><span>Agent to Design</span></p>
        <h1 id="bienvenue-titre">Dessinez la page.<br/>Shape la construit.</h1>
        <p className="bienvenue-chapeau">Tracez les blocs à main levée dans cette fenêtre en disant ce qu’ils contiennent. Shape compose la page avec les composants du catalogue, puis vous la retouchez en parlant, en écrivant ou en cliquant.</p>
        <ol className="bienvenue-etapes">
          <li><b>Esquisser</b><span>Un rectangle est un bloc, un trait une ligne de texte, un rectangle barré une image. Décrivez chaque forme à voix haute.</span></li>
          <li><b>Générer</b><span>« Terminer et générer », ou un clic sur le micro : la page se construit d’après le dessin et vos paroles.</span></li>
          <li><b>Retoucher</b><span>Dans Édition, touchez un élément pour le modifier, glissez-le, placez-le à côté d’un autre ou ajoutez-en un.</span></li>
        </ol>
        <div className="bienvenue-actions">
          <button ref={premier} className="principal" disabled={envoi} onClick={()=>void esquisser()}>{envoi?'Ouverture…':'Esquisser une page'}</button>
          <button onClick={fermer}>{nom?'Continuer « '+nom+' »':'Continuer'}</button>
          <button className="discret" aria-expanded={confirmation} onClick={()=>confirmer(!confirmation)}>Nouveau projet</button>
        </div>
        {projet.erreur&&<p role="alert">{projet.erreur}</p>}
        {confirmation&&<div className="bienvenue-confirmation" role="alertdialog" aria-label="Nouveau projet">
          <p>Le projet actuel ({pages.length} page{pages.length>1?'s':''}) sera archivé. Vous pourrez le rouvrir depuis Pages, section « Nouveau projet et archives ».</p>
          <button className="principal" disabled={envoi} onClick={()=>void recommencer()}>Archiver et recommencer</button>
          <button onClick={()=>confirmer(false)}>Annuler</button>
        </div>}
        <p className="bienvenue-note">Vous pouvez aussi décrire une page dans le chat de la télécommande.</p>
      </div>
      <svg className="bienvenue-schema" viewBox="0 0 360 300" aria-hidden="true">
        <g fill="none" stroke="#14213b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 30c40-3 82-1 120 1M24 31c-1 10 0 18 1 26M141 29c1 9 1 19 0 28M25 57c38 2 79 1 116-1"/>
          <path d="M24 80c26 1 54-1 80 0M24 96c34 1 70 0 104-1"/>
          <path d="M23 122c18-1 37 0 54 1l1 52c-18 1-36 0-54-1zM24 123l53 51M77 123l-53 52"/>
          <path d="M90 122c17 0 35 1 52 0l-1 53c-17 0-34 1-51 0z"/>
          <path d="M26 200c14 0 26 1 38-1 1 6 0 11 0 16-13 1-25 0-38 0z"/>
        </g>
        <g fill="#c8102e" fontFamily="system-ui,sans-serif" fontSize="12" fontWeight="600">
          <text x="148" y="40">1</text><text x="134" y="92">2</text><text x="66" y="118">3</text><text x="146" y="134">4</text><text x="70" y="212">5</text>
        </g>
        <path d="M168 150h26m-8-8 8 8-8 8" fill="none" stroke="#343ab6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
        <rect x="206" y="20" width="136" height="214" rx="10" fill="white" stroke="#d5ddec"/>
        <rect x="218" y="34" width="112" height="22" rx="4" fill="#14213b"/>
        <rect x="218" y="68" width="84" height="6" rx="3" fill="#9aa6bd"/><rect x="218" y="80" width="104" height="6" rx="3" fill="#9aa6bd"/>
        <rect x="218" y="98" width="52" height="56" rx="6" fill="#e3ebfa"/><rect x="278" y="98" width="52" height="56" rx="6" fill="#eef1fb" stroke="#d5ddec"/>
        <path d="M226 144l10-12 8 8 6-6 12 10" fill="none" stroke="#343ab6" strokeWidth="2" strokeLinejoin="round"/>
        <rect x="286" y="108" width="36" height="5" rx="2.5" fill="#9aa6bd"/><rect x="286" y="118" width="28" height="5" rx="2.5" fill="#c4cbd8"/>
        <rect x="218" y="168" width="58" height="22" rx="11" fill="#343ab6"/>
      </svg>
    </div>
  </div>
}
