import {taille} from './dimensions.mjs'
import {teinte} from './fonds.mjs'
import {useSignalValue} from '@a2ui/react'
import {autres,Ancre,OutilsEntete,MenuEntete} from './suite'
// Les composants React du mini-catalogue DSFR : les contrats de ../contrats.ts rendus par les vrais composants
// @codegouvfr/react-dsfr 1.36.2. Parades retenues pour l'élément hôte de @a2ui/react :
//   - Grille : elle rend ELLE-MÊME le <div class="fr-col-N"> autour de chaque Colonne (la largeur est lue chez l'enfant) ;
//   - GroupeBoutons, Onglets : les enfants du catalogue deviennent le tableau de propriétés du composant react-dsfr.
import {Catalog} from '@a2ui/web_core';
import {createComponentImplementation} from '@a2ui/react';
import {fr} from '@codegouvfr/react-dsfr';
import {Button} from '@codegouvfr/react-dsfr/Button';
import {ButtonsGroup} from '@codegouvfr/react-dsfr/ButtonsGroup';
import {Input} from '@codegouvfr/react-dsfr/Input';
import {Tabs} from '@codegouvfr/react-dsfr/Tabs';
import {Table} from '@codegouvfr/react-dsfr/Table';
import {Alert} from '@codegouvfr/react-dsfr/Alert';
import {Card} from '@codegouvfr/react-dsfr/Card';
import {Breadcrumb} from '@codegouvfr/react-dsfr/Breadcrumb';
import * as C from './contrats';
import {creerComposantParent} from '../../packages/rendu/enfants';
import './revue.css'
import {Studio} from './Studio'
import {Libre} from './libre';
import {versAlerte, versBouton, versChampSaisie, versFilAriane, versGroupeBoutons, versOnglets, versTableau} from './adaptateur';

const jetons = (enfants: unknown): string[] => (Array.isArray(enfants) ? (enfants as string[]) : []);
const TAILLE = {chapeau: 'fr-text--lead', normal: undefined, petit: 'fr-text--sm'} as const;

const debut=['LiensEvitement','Entete','EnteteConnectee','NavigationPrincipale']
export const Page = creerComposantParent(C.PageApi, ({enfants,buildChild,props})=>{
  const id='contenu-'+useId()
  const estOutil=(e:typeof enfants[number])=>e.type==='ParametresAffichage'&&e.props.mode==='jourNuit'
  const outils=enfants.filter(estOutil)
  const entete=enfants.find(e=>e.type==='Entete'||e.type==='EnteteConnectee')
  // Avec un en-tête, l'ancien menu séparé s'affiche dans l'en-tête.
  const menu=entete?enfants.find(e=>e.type==='NavigationPrincipale')?.props.liens:undefined
  const automatiques=outils.filter(e=>!e.props.alignerAvec)
  const actions=automatiques.length?<div style={{display:'flex',justifyContent:'flex-end',marginInlineStart:'auto'}}>
    {automatiques.map(e=>buildChild(e.jeton))}
  </div>:null
  const afficher=(type:string)=>enfants.filter(e=>e.type===type).map(e=>buildChild(e.jeton))
  const contenu=enfants.filter(e=>!estOutil(e)&&!debut.includes(e.type)&&e.type!=='PiedPage')
  const visuels=contenu.filter(e=>e.type==='ContenuMedias')
  if(props.studio)return <Studio id={id} outil={props.studio}
    entete={enfants.filter(e=>e.type!=='Bouton').map(e=>buildChild(e.jeton))}
    actions={afficher('Bouton')}/>
  return <Ancre.Provider value={id}><div className="page-dsfr">
    {!entete&&actions&&<header className="fr-container fr-pt-2w">{actions}</header>}
    <MenuEntete.Provider value={menu}>{debut.filter(type=>!(entete&&type==='NavigationPrincipale')).map(type=>enfants.filter(e=>e.type===type).map(e=>
      <OutilsEntete.Provider key={e.id} value={e===entete?actions:null}>{buildChild(e.jeton)}</OutilsEntete.Provider>))}</MenuEntete.Provider>
    <main data-presentation={props.presentation} data-composition={props.composition} id={id} tabIndex={-1} className={fr.cx('fr-container','fr-my-4w')}>
      {props.composition&&visuels.length>0&&<div className="gravures">{visuels.map(e=>buildChild(e.jeton))}</div>}
      <div style={props.composition?undefined:{display:'contents'}} className={props.composition?'notice-oeuvre':undefined}>
      {contenu.filter(e=>!props.composition||!visuels.includes(e)).map(e=>{
        const alignes=outils.filter(o=>o.props.alignerAvec===e.id)
        if(!alignes.length)return buildChild(e.jeton)
        return <div key={e.id} className="ligne-outils">
          <div style={{flex:1,minWidth:0}}>{buildChild(e.jeton)}</div>
          {alignes.map(o=>buildChild(o.jeton))}
        </div>
      })}
      </div>
    </main>
    {afficher('PiedPage')}
  </div></Ancre.Provider>
})

// Parade (i) : la Grille pose le <div class="fr-col-N"> ; la Colonne ne rend que son contenu.
export const Grille = creerComposantParent(C.GrilleApi, ({enfants, buildChild}) => (
  <div className={fr.cx('fr-grid-row', 'fr-grid-row--gutters')}>
    {enfants.map(e => (
      <div key={e.jeton} data-case={e.id} className={`fr-col-${e.props.largeur}`}>{buildChild(e.jeton)}</div>
    ))}
  </div>
));
export const Colonne = createComponentImplementation(C.ColonneApi, ({props, buildChild}) => (
  <>{jetons(props.enfants).map(e => buildChild(e))}</>
));

export const Titre = createComponentImplementation(C.TitreApi, ({props}) => {
  const Balise = `h${props.niveau}` as 'h1';
  const couleurs = {standard:undefined, bleu:'var(--text-title-blue-france)', rouge:'var(--text-title-red-marianne)', vert:'var(--text-action-high-green-emeraude)'};
  const color = couleurs[props.couleur ?? 'standard'];
  // Les grandes tailles reprennent les classes d'affichage du DSFR (fr-display--sm à --xl).
  const tailles = {normale:`fr-h${props.niveau}`, grande:'fr-display--xs', 'tres-grande':'fr-display--md', geante:'fr-display--xl'};
  const alignements = {gauche:undefined, centre:'center', droite:'right'} as const;
  const style = {color, textAlign:alignements[props.alignement ?? 'gauche'], fontStyle:props.styleTitre === 'italique' ? 'italic' : undefined};
  return <Balise className={tailles[props.tailleTitre ?? 'normale']} style={Object.values(style).some(Boolean) ? style : undefined}>{props.texte}</Balise>;
});

export const Texte = createComponentImplementation(C.TexteApi, ({props}) => (
  <p className={TAILLE[props.taille ?? 'normal']}>{props.texte}</p>
));

export const Bouton = createComponentImplementation(C.BoutonApi, ({props}) => <Button {...versBouton(props)} />);

// Parade (ii) : les Bouton enfants ne sont pas rendus par buildChild ; leurs propriétés deviennent `buttons`.
export const GroupeBoutons = creerComposantParent(C.GroupeBoutonsApi, ({props, enfants}) =>
  enfants.length ? <ButtonsGroup {...versGroupeBoutons(props, enfants)} /> : null,
);

export const ChampSaisie = createComponentImplementation(C.ChampSaisieApi, ({props, accessibilityRef}) => (
  <Input {...versChampSaisie(props, accessibilityRef)} />
));

// Parade (ii) : le libellé vient de chaque Onglet enfant ; son contenu est rendu par le moteur dans le panneau.
export const Onglets = creerComposantParent(C.OngletsApi, ({enfants, buildChild}) =>
  enfants.length ? <Tabs {...versOnglets(enfants, jeton => buildChild(jeton))} /> : null,
);
export const Onglet = createComponentImplementation(C.OngletApi, ({props, buildChild}) => (
  <>{jetons(props.enfants).map(e => buildChild(e))}</>
));

export const Tableau = createComponentImplementation(C.TableauApi, ({props}) => <Table {...versTableau(props)} />);
export const Alerte = createComponentImplementation(C.AlerteApi, ({props}) => <Alert {...versAlerte(props)} />);

export const Carte = createComponentImplementation(C.CarteApi, ({props}) =>
  props.lien ? (
    <Card title={props.titre} desc={props.description} linkProps={{href: props.lien}} enlargeLink />
  ) : (
    <Card title={props.titre} desc={props.description} />
  ),
);

export const FilAriane = createComponentImplementation(C.FilArianeApi, ({props}) => <Breadcrumb {...versFilAriane(props)} />);

export const COMPOSANTS_DSFR = [
  Page, Grille, Colonne, Titre, Texte, Bouton, GroupeBoutons, ChampSaisie, Onglets, Onglet, Tableau, Alerte, Carte, FilAriane, Libre,
];

import SelectNext from '@codegouvfr/react-dsfr/SelectNext'
import {Checkbox} from '@codegouvfr/react-dsfr/Checkbox'
import {RadioButtons} from '@codegouvfr/react-dsfr/RadioButtons'
import {Badge} from '@codegouvfr/react-dsfr/Badge'
import {Tag} from '@codegouvfr/react-dsfr/Tag'
import {Pagination} from '@codegouvfr/react-dsfr/Pagination'

import {useState,useId} from 'react'
function Pages({page,nombre}:{page:number,nombre:number}){
  const [active,choisir]=useState(page)
  return <Pagination count={nombre} defaultPage={active} getPageLinkProps={i=>({
    href:'#page-'+i,onClick:(e:React.MouseEvent)=>{e.preventDefault();choisir(i)}
  })}/>
}

const options=(p:string[])=>p.map(label=>({label,nativeInputProps:{value:label}}))
const vues:Record<string,(p:any,contenu:()=>React.ReactNode)=>React.ReactNode>={
  ...autres,
  Lien:p=><a className="fr-link" href={p.lien}>{p.libelle}</a>,
  ListeDeroulante:p=><SelectNext label={p.libelle} options={p.options.map((label:string)=>({label,value:label}))}/>,
  CaseACocher:p=><Checkbox legend={p.libelle} options={options(p.options)}/>,
  BoutonRadio:p=><RadioButtons legend={p.libelle} options={options(p.options)}/>,
  Badge:p=><Badge severity={p.severite}>{p.texte}</Badge>,
  Tag:p=><Tag>{p.texte}</Tag>,
  Pagination:p=><Pages key={p.page+'-'+p.nombre} page={p.page} nombre={p.nombre}/>,
  Conteneur:(_,contenu)=><div className="fr-container">{contenu()}</div>,
  Pile:(_,contenu)=><div className="pile-shape" style={{display:'grid',gap:'var(--ecart-pile,1.5rem)'}}>{contenu()}</div>
}
const suite=C.CONTRATS.slice(C.BASE.length).map(api=>createComponentImplementation(api,({props,buildChild})=>
  <>{vues[api.name](props,()=>jetons((props as any).enfants).map(e=>buildChild(e)))}</>))
const reperables=[...COMPOSANTS_DSFR,...suite].map(c=>{
  const Vue=c.view!
  function Noeud(p:React.ComponentProps<typeof Vue>){
    const props=useSignalValue(p.node.props)
    const fond=teinte(props.fond)
    const dimensionne=c!==Bouton&&!!(props.rotation||props.largeurPct||props.hauteurMin||props.ombre&&props.ombre!=='aucune')
    const backgroundColor=c===Bouton?undefined:fond
    return <div data-dimensionne={dimensionne?true:undefined}
      style={backgroundColor||dimensionne?{display:'flow-root',backgroundColor,...taille(props)}:{display:'contents'}}
      data-fond={backgroundColor?true:undefined} data-noeud={p.node.componentId} data-matrice={c===Tableau?'oui':undefined}><Vue {...p}/></div>
  }
  return {...c,view:Noeud}
})
export const catalogueDsfr=new Catalog(C.ID_CATALOGUE,'1.0',reperables,[],C.OPTIONS_CATALOGUE)
