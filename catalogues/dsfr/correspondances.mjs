import fiches from './fiches.json' with {type:'json'}
// La fiche courante peut décrire une version plus récente que celle du rendu.
const correspondances={
  Page:['container'],Titre:['h1'],Texte:['text'],Bouton:['btn','Button'],GroupeBoutons:['btns-group','ButtonsGroup','Bouton'],
  Lien:['link'],ChampSaisie:['input','Input','Champ de saisie'],ListeDeroulante:['select','SelectNext','Liste déroulante'],
  CaseACocher:['checkbox-group','Checkbox','Case à cocher'],BoutonRadio:['radio-group','RadioButtons','Bouton radio'],
  Tableau:['table','Table'],Badge:['badge','Badge'],Tag:['tag','Tag'],Alerte:['alert','Alert'],
  Onglets:['tabs','Tabs','Onglet'],Onglet:['tabs__panel','Tabs'],Carte:['card','Card'],FilAriane:['breadcrumb','Breadcrumb',"Fil d'Ariane"],
  Pagination:['pagination','Pagination'],Grille:['grid-row'],Colonne:['col'],Conteneur:['container'],Pile:[],Libre:[]
}
import {lots} from './lots.mjs'
for(const l of lots)correspondances[l.api.name]=[l.classe,l.react,l.fiche]
export function documenter(doc){
  for(const [nom,c] of Object.entries(doc.components)){
    const [classe,react,fiche=nom]=correspondances[nom]
    c.metadata={extensions:{dsfr:{version:'1.14.2',classe:classe?'fr-'+classe:null,react:react??null,
      fiche:fiches[fiche]??null,etat:lots.find(l=>l.api.name===nom)?.etat??(nom==='Libre'?'hors catalogue':fiches[fiche]?'composant':'composition')}}}
  }
  return doc
}
