import {exemple,ouvrirImage} from './Apercu'
import {useEffect,useRef,useState} from 'react'
import {Icone} from '../editeur/Icone'
import {couple} from '../editeur/projet'
import {tr} from '../editeur/langue'
import {formats,tailleMax,maxReferences} from './piece.mjs'

export type Piece={nom:string,numero?:number,url?:string,planche?:boolean}
export function Pieces({choisir,bloque,vision,fichiers,erreur,lire,total,inserer}:{
  total:number,inserer:(voix:boolean)=>void,choisir:(pieces:Piece[])=>void,bloque:boolean,vision:boolean,fichiers:boolean,
  erreur:(message:string)=>void,lire:(actif:boolean)=>void
}){
  const [ouvert,montrer]=useState(false)
  const zone=useRef<HTMLDivElement>(null)
  const fichier=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    if(!ouvert)return
    function fermer(e:Event){if(!zone.current?.contains(e.target as Node))montrer(false)}
    document.addEventListener('pointerdown',fermer)
    document.addEventListener('focusin',fermer)
    return ()=>{document.removeEventListener('pointerdown',fermer);document.removeEventListener('focusin',fermer)}
  },[ouvert])
  async function ajouter(files:File[]){
    montrer(false)
    if(files.length+total>maxReferences)return erreur(tr('4 images maximum par message.','Up to 4 images per message.'))
    if(files.some(file=>!formats.includes(file.type)||file.size>tailleMax))return erreur('Choisissez une image PNG, JPEG ou WebP de 5 Mo maximum.')
    lire(true)
    try{
      const lot=await Promise.all(files.map(async file=>{
      const lecteur=new FileReader()
      const url=await new Promise<string>((ok,non)=>{
        lecteur.onload=()=>ok(String(lecteur.result))
        lecteur.onerror=non
        lecteur.readAsDataURL(file)
      })
      const img=new Image()
      img.src=url
      await img.decode()
      return {nom:file.name,url}
      }))
      choisir(lot)
    }catch{erreur('Image illisible. Choisissez un autre fichier.')}
    finally{lire(false)}
  }
  return <div className="pieces" ref={zone} onKeyDown={e=>{
    if(e.key==='Escape'){montrer(false);zone.current?.querySelector('button')?.focus()}
  }}>
    <button className="ajouter" type="button" disabled={bloque} aria-label="Ajouter une pièce jointe" title="Ajouter une pièce jointe"
      aria-expanded={ouvert} onClick={()=>montrer(!ouvert)}><Icone nom={couple?"Trombone":"Plus"}/>{!couple&&tr("Ajouter","Add")}</button>
    <input hidden ref={fichier} type="file" multiple aria-label="Fichier image" accept={formats.join(',')} onChange={e=>{
      const files=Array.from(e.target.files??[])
      e.target.value=''
      if(files.length)void ajouter(files)
    }}/>
    {ouvert&&<div className="menu-pieces">
      {vision?<>
        {fichiers?<button type="button" title={tr('Jusqu’à 4 images · 5 Mo chacune','Up to 4 images · 5 MB each')} onClick={()=>fichier.current?.click()}><Icone nom="Image"/>{tr('Images de référence','Reference images')}</button>:<span>Ce serveur ne gère pas les fichiers.</span>}
        <button type="button" className="joindre-planche" onClick={()=>{montrer(false);if(!ouvrirImage(exemple,()=>choisir([exemple])))erreur('Autorisez les fenêtres pour ouvrir le catalogue.')}}><Icone nom="Fenêtre"/>{tr('Voir le catalogue','View catalog')}</button>
      </>:<span>{tr('Modèle texte seul. Choisissez un modèle avec vision pour joindre des images.','Text-only model. Choose a vision model for images.')}</span>}
      <button type="button" onClick={()=>{montrer(false);inserer(true)}}><Icone nom="Voix"/>{tr('Insérer la dictée','Insert dictation')}</button>
      <button type="button" onClick={()=>{montrer(false);inserer(false)}}><Icone nom="Annoter"/>{tr('Insérer les remarques','Insert notes')}</button>
    </div>}
  </div>
}
