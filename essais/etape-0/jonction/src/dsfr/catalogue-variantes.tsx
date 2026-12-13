// Variantes de comparaison (question 2). Mêmes contrats, même identifiant de catalogue ; seuls changent
// la Grille, la Colonne et le GroupeBoutons :
//   - Grille/Colonne SANS parade : la Colonne rend elle-même son <div class="fr-col-N">, l'élément hôte
//     <a2ui-react-colonne> se retrouve donc entre .fr-grid-row et .fr-col-N ;
//   - GroupeBoutons en parade (i) « enveloppe » : le groupe écrit <ul class="fr-btns-group"><li>…</li></ul> à la main
//     et rend chaque Bouton par buildChild (l'hôte est DANS le <li>).
import {Catalog} from '@a2ui/web_core';
import {createComponentImplementation} from '@a2ui/react';
import {fr} from '@codegouvfr/react-dsfr';
import * as C from '../contrats';
import {COMPOSANTS_DSFR} from './catalogue-dsfr';

const jetons = (enfants: unknown): string[] => (Array.isArray(enfants) ? (enfants as string[]) : []);
const ALIGNEMENT = {gauche: 'fr-btns-group--left', centre: 'fr-btns-group--center', droite: 'fr-btns-group--right'} as const;

export const GrilleSansParade = createComponentImplementation(C.GrilleApi, ({props, buildChild}) => (
  <div className={fr.cx('fr-grid-row', 'fr-grid-row--gutters')}>{jetons(props.enfants).map(e => buildChild(e))}</div>
));
export const ColonneSansParade = createComponentImplementation(C.ColonneApi, ({props, buildChild}) => (
  <div className={`fr-col-${props.largeur}`}>{jetons(props.enfants).map(e => buildChild(e))}</div>
));

export const GroupeBoutonsEnveloppe = createComponentImplementation(C.GroupeBoutonsApi, ({props, buildChild}) => (
  <ul className={fr.cx('fr-btns-group', 'fr-btns-group--inline', ALIGNEMENT[props.alignement ?? 'gauche'], 'fr-btns-group--icon-left')}>
    {jetons(props.enfants).map(e => <li key={e}>{buildChild(e)}</li>)}
  </ul>
));

const remplaces = new Set(['Grille', 'Colonne', 'GroupeBoutons']);
export const catalogueVariantes = new Catalog(
  C.ID_CATALOGUE, '1.0',
  [...COMPOSANTS_DSFR.filter(c => !remplaces.has(c.name)), GrilleSansParade, ColonneSansParade, GroupeBoutonsEnveloppe],
  [], C.OPTIONS_CATALOGUE,
);
