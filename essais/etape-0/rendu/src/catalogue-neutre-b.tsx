// Second jeu de composants React pour LES MÊMES contrats (question 6) :
// mêmes noms, mêmes schémas, autre HTML, autre identifiant de catalogue.
import {Catalog} from '@a2ui/web_core';
import {RequiredV1Point0Implementation} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';
import {PageApi, TexteApi, BoutonApi, ChampSaisieApi} from './catalogue-neutre';
import {ID_CATALOGUE_NEUTRE_B} from './identifiants';

const PageB = createComponentImplementation(PageApi, ({props, buildChild}) => (
  <section data-composant="Page" className="jeu-b">
    {props.titre ? <header>{props.titre}</header> : null}
    <ul>
      {(Array.isArray(props.enfants) ? (props.enfants as unknown[]) : []).map(e => {
        const enfant = typeof e === 'string' ? {id: e, basePath: undefined} : (e as {id: string; basePath?: string});
        return <li key={`${enfant.basePath ?? ''}:${enfant.id}`}>{buildChild(enfant.id, enfant.basePath)}</li>;
      })}
    </ul>
  </section>
));

const TexteB = createComponentImplementation(TexteApi, ({props}) => (
  <blockquote data-composant="Texte" className="jeu-b">{props.texte}</blockquote>
));

const BoutonB = createComponentImplementation(BoutonApi, ({props}) => (
  <a role="button" tabIndex={0} data-composant="Bouton" className="jeu-b" onClick={() => props.action()}>
    → {props.libelle}
  </a>
));

const ChampSaisieB = createComponentImplementation(ChampSaisieApi, ({props}) => (
  <div data-composant="ChampSaisie" className="jeu-b">
    <textarea
      aria-label={props.libelle}
      placeholder={props.libelle}
      value={props.valeur ?? ''}
      onChange={e => props.setValeur(e.target.value)}
    />
  </div>
));

export {ID_CATALOGUE_NEUTRE_B};
export const catalogueNeutreB = new Catalog(
  ID_CATALOGUE_NEUTRE_B,
  '1.0',
  [PageB, TexteB, BoutonB, ChampSaisieB],
  [RequiredV1Point0Implementation],
  {title: 'Catalogue neutre, jeu B (essai étape 0)'},
);
