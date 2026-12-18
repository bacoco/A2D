import {useEffect,useRef,useState} from 'react'
import {localiser} from '../editeur/cibles'
import type {ProjetExporte} from './lecteur'
import './commentaires.css'

export type Ancre={page:string,composant:string,version:number,origine:string,nom:string,type:string,empreinte:string,position:{parent:string|null,rang:number}}
export type Note={id:string,texte:string,ancre:Ancre}
function identifiant(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
export function useCommentaires(projet:ProjetExporte,page:ProjetExporte['pages'][number]){
  const [mode,activer]=useState(false)
  const cle='shape-commentaires:'+projet.instantane
  const [memoire]=useState(()=>{
    try{const r=JSON.parse(sessionStorage.getItem(cle)??'null');if(Array.isArray(r?.notes)&&r.notes.length<=100&&r.notes.every((n:Note)=>typeof n?.id==='string'&&typeof n.texte==='string'&&typeof n.ancre?.page==='string'&&typeof n.ancre.composant==='string'))return {notes:r.notes as Note[],modifie:!!r.modifie}}
    catch{}return {notes:[] as Note[],modifie:false}
  })
  const [notes,noter]=useState<Note[]>(memoire.notes)
  const [modifie,indiquerModification]=useState(memoire.modifie)
  useEffect(()=>{
    if(!projet.instantane)return
    try{sessionStorage.setItem(cle,JSON.stringify({notes,modifie}))}catch{}
    if(!modifie||!notes.length)return
    const avertir=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',avertir)
    return ()=>window.removeEventListener('beforeunload',avertir)
  },[notes,modifie,cle])
  const [cible,designer]=useState<Ancre>()
  const [texte,saisir]=useState('')
  const [edition,editer]=useState<string>()
  const [message,dire]=useState('')
  const saisie=useRef<HTMLTextAreaElement>(null)
  const ancrages=page.ancrages??[]
  function choisir(id:string){
    const a=ancrages.find(a=>a.composant===id)
    if(!a){dire('Choisissez un élément de la maquette.');return}
    designer(a);editer(undefined);dire('');requestAnimationFrame(()=>saisie.current?.focus())
  }
  useEffect(()=>{
    const element=cible&&mode?document.querySelector(`[data-surface="${CSS.escape(cible.page)}"] :is([data-noeud="${CSS.escape(cible.composant)}"],[data-enfant="${CSS.escape(cible.composant)}"])`):null
    element?.classList.add('repere-commentaire')
    return ()=>{element?.classList.remove('repere-commentaire')}
  },[cible,mode])
  useEffect(()=>{designer(undefined);editer(undefined);dire('')},[page.surface.surfaceId])
  function enregistrer(){
    if(!texte.trim()||!cible)return
    if(!edition&&notes.length>=100){dire('Téléchargez puis retirez quelques commentaires avant d’en ajouter.');return}
    const id=edition??identifiant(),n={id,texte:texte.trim(),ancre:cible}
    noter(ancien=>edition?ancien.map(x=>x.id===id?n:x):[...ancien,n]);indiquerModification(true)
    designer(undefined);saisir('');editer(undefined)
  }
  function exporter(){
    const donnees={format:'shape-commentaires/v1',projetId:projet.projetId,instantane:projet.instantane,revisionProjet:projet.revisionProjet,notes}
    const url=URL.createObjectURL(new Blob([JSON.stringify(donnees,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download='commentaires-shape.json';a.click();indiquerModification(false);setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const disponible=!!projet.projetId&&!!projet.instantane&&Number.isSafeInteger(projet.revisionProjet)&&Array.isArray(page.ancrages)
  const panneau=disponible&&<aside className="lecteur-commentaires" aria-label="Commentaires">
    <button aria-pressed={mode} onClick={()=>activer(v=>!v)}>{mode?'Reprendre la navigation':'Commenter'}{notes.length>0?' · '+notes.length:''}</button>
    {mode&&<>
      <p>Cliquez sur un élément de la maquette ou choisissez-le dans la liste.</p>
      <label>Élément<select value={cible?.page===page.surface.surfaceId?cible.composant:''} onChange={e=>choisir(e.target.value)}><option value="">Sélectionner</option>{ancrages.map(a=><option key={a.composant} value={a.composant}>{a.nom} · {a.composant}</option>)}</select></label>
      {cible&&<form onSubmit={e=>{e.preventDefault();enregistrer()}}><label>Remarque<textarea ref={saisie} value={texte} onChange={e=>saisir(e.target.value)} maxLength={2000}/></label>
        <button disabled={!texte.trim()}>{edition?'Modifier la remarque':'Ajouter la remarque'}</button><button type="button" onClick={()=>{designer(undefined);editer(undefined);saisir('')}}>Annuler</button></form>}
      {notes.length>0&&<ol>{notes.map(n=><li key={n.id}><small>{n.ancre.page}/{n.ancre.composant} · v{n.ancre.version}</small><p>{n.texte}</p><button onClick={()=>{designer(n.ancre);saisir(n.texte);editer(n.id);requestAnimationFrame(()=>saisie.current?.focus())}}>Modifier</button><button onClick={()=>{noter(v=>v.filter(x=>x.id!==n.id));indiquerModification(true);if(edition===n.id){editer(undefined);designer(undefined);saisir('')}}}>Retirer</button></li>)}</ol>}
      <button disabled={!notes.length} onClick={exporter}>Télécharger les commentaires</button>
      {message&&<p role="status">{message}</p>}
    </>}
  </aside>
  return {mode:disponible&&mode,panneau,selectionner:(el:Element)=>choisir(localiser(el)?.id??'')}
}
