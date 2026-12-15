import {taille} from './dimensions.mjs'
import {teinte} from './fonds.mjs'
// L'ADAPTATEUR : contrat du catalogue (JSON sérialisable, déjà résolu par le moteur) → propriétés react-dsfr.
// Fonctions pures, sans JSX : c'est la seule traduction « noms du catalogue → noms de react-dsfr ».
import {createElement,type ChangeEvent} from 'react';
import type {ButtonProps} from '@codegouvfr/react-dsfr/Button';
import type {ButtonsGroupProps} from '@codegouvfr/react-dsfr/ButtonsGroup';
import type {InputProps} from '@codegouvfr/react-dsfr/Input';
import type {TabsProps} from '@codegouvfr/react-dsfr/Tabs';
import type {TableProps} from '@codegouvfr/react-dsfr/Table';
import type {BreadcrumbProps} from '@codegouvfr/react-dsfr/Breadcrumb';
import type {AlertProps} from '@codegouvfr/react-dsfr/Alert';
import type {ReactNode} from 'react';
import type {Enfant} from '../../packages/rendu/enfants';

const PRIORITE = {primaire: 'primary', secondaire: 'secondary', tertiaire: 'tertiary'} as const;
const ALIGNEMENT = {gauche: 'left', centre: 'center', droite: 'right'} as const;
export const SEVERITE = {info: 'info', succes: 'success', avertissement: 'warning', erreur: 'error'} as const;

type BoutonResolu = {largeurPct?:number;hauteurMin?:number;fond?:string; libelle?: string; priorite?: keyof typeof PRIORITE; action?: () => void};

/** Bouton : `action` (déjà une fonction liée au composant) → `onClick`. */
export const versBouton = (p: BoutonResolu,id?:string): ButtonProps => ({
  children: p.libelle ?? '',
  priority: PRIORITE[p.priorite ?? 'primaire'],
  onClick: () => p.action?.(),
  nativeButtonProps: {'data-enfant':id,style:{...taille(p),...(teinte(p.fond)?{backgroundColor:teinte(p.fond),color:'var(--text-default-grey)'}:{})}},
});

/** GroupeBoutons : les enfants Bouton du catalogue → le tableau `buttons`. */
export const versGroupeBoutons = (p: {alignement?: keyof typeof ALIGNEMENT}, enfants: Enfant[]): ButtonsGroupProps => ({
  // Des boutons à largeur réglée s'empilent : en ligne, leur pourcentage ne se rapporterait qu'à leur propre texte.
  inlineLayoutWhen: enfants.some(e => (e.props as BoutonResolu).largeurPct) ? 'never' : 'always',
  alignment: ALIGNEMENT[p.alignement ?? 'gauche'],
  buttons: enfants.map(e => versBouton(e.props as BoutonResolu,e.id)) as ButtonsGroupProps['buttons'],
});

/** ChampSaisie : valeur liée ↔ `nativeInputProps` ; la saisie écrit dans le modèle de données par le setter du moteur. Sans valeur, le champ reste libre. */
export const versChampSaisie = (
  p: {libelle?: string; valeur?: string; aide?: string; setValeur: (v: string) => void},
  refAccessibilite?: (e: Element | null) => void,
): InputProps => ({
  label: p.libelle ?? '',
  hintText: p.aide,
  nativeInputProps: p.valeur === undefined ? {ref: refAccessibilite} : {
    ref: refAccessibilite,
    value: p.valeur,
    onChange: (e: ChangeEvent<HTMLInputElement>) => p.setValeur(e.target.value),
  },
});

/** Onglets : les enfants Onglet → le tableau `tabs` ; le contenu de chaque onglet est rendu par le moteur. */
export const versOnglets = (enfants: Enfant[], contenu: (jeton: string) => ReactNode): TabsProps.Uncontrolled => ({
  tabs: enfants.map(e => ({label: createElement('span',{'data-enfant':e.id,style:{display:'inline-block',...taille(e.props),backgroundColor:teinte(e.props.fond)}},e.props.libelle ?? ''), content: contenu(e.jeton)})),
});

/** FilAriane : `segments` [{libelle, lien}] → [{label, linkProps}]. */
export const versFilAriane = (p: {segments: {libelle: string; lien: string}[]; pageCourante?: string}): BreadcrumbProps => ({
  segments: p.segments.map(s => ({label: s.libelle, linkProps: {href: s.lien}})),
  currentPageLabel: p.pageCourante ?? '',
});

/** Tableau : `lignes` (cellules déjà résolues) → `data`. */
export const versTableau = (p: {titre?: string; entetes: string[]; lignes: (string | undefined)[][]}): TableProps => ({
  caption: p.titre,
  headers: p.entetes,
  data: p.lignes.map(ligne => ligne.map(cellule => cellule ?? '')),
});

export const versAlerte = (p: {severite: keyof typeof SEVERITE; titre?: string; description?: string}): AlertProps => ({
  severity: SEVERITE[p.severite],
  title: p.titre ?? '',
  ...(p.description ? {description: p.description} : {}),
});
