// Catalogue NEUTRE de l'essai : 4 composants en HTML simple, protocole A2UI 1.0.
// Le contrat (nom + schéma Zod + parents/enfants permis) est séparé du rendu React.
import {z} from 'zod';
import {Catalog} from '@a2ui/web_core';
import {CommonSchemas, RequiredV1Point0Implementation} from '@a2ui/web_core/v1_0';
import {createComponentImplementation} from '@a2ui/react';

import {ID_CATALOGUE_NEUTRE} from './identifiants';
export {ID_CATALOGUE_NEUTRE};

// --- 1. Les contrats (ce que le modèle a le droit d'écrire) ---
export const PageApi = {
  name: 'Page',
  schema: z
    .object({
      titre: CommonSchemas.DynamicString.optional(),
      enfants: CommonSchemas.ChildList,
    })
    .strict(),
  allowedParents: ['Surface'], // « Surface » = le parent de la racine
  allowedChildren: ['Texte', 'Bouton', 'ChampSaisie'],
};

export const TexteApi = {
  name: 'Texte',
  schema: z
    .object({
      texte: CommonSchemas.DynamicString,
      niveau: z.enum(['paragraphe', 'titre']).optional(),
    })
    .strict(),
};

export const BoutonApi = {
  name: 'Bouton',
  schema: z
    .object({
      libelle: CommonSchemas.DynamicString,
      action: CommonSchemas.Action,
    })
    .strict(),
};

export const ChampSaisieApi = {
  name: 'ChampSaisie',
  schema: z
    .object({
      libelle: CommonSchemas.DynamicString,
      // Facultatif : sans liaison, le champ garde un état local React (sert au test de la question 4).
      valeur: CommonSchemas.DynamicString.optional(),
      '@checks': CommonSchemas.Checkable.shape['@checks'],
    })
    .strict(),
};

// --- 2. Les rendus React (jeu « A ») ---
import {useState} from 'react';

export const Page = createComponentImplementation(PageApi, ({props, buildChild}) => (
  <main data-composant="Page">
    {props.titre ? <h1>{props.titre}</h1> : null}
    {/* Constaté à l'exécution : un enfant résolu arrive comme une chaîne (son id), ou comme
        {id, basePath} quand il vient d'un gabarit lié à une liste de données. */}
    {(Array.isArray(props.enfants) ? (props.enfants as unknown[]) : []).map(e => {
      const enfant = typeof e === 'string' ? {id: e, basePath: undefined} : (e as {id: string; basePath?: string});
      return <div key={`${enfant.basePath ?? ''}:${enfant.id}`}>{buildChild(enfant.id, enfant.basePath)}</div>;
    })}
  </main>
));

export const Texte = createComponentImplementation(TexteApi, ({props}) =>
  props.niveau === 'titre' ? (
    <h2 data-composant="Texte">{props.texte}</h2>
  ) : (
    <p data-composant="Texte">{props.texte}</p>
  ),
);

export const Bouton = createComponentImplementation(BoutonApi, ({props}) => (
  // props.action est déjà une fonction prête à appeler : elle émet le message `action`.
  <button type="button" data-composant="Bouton" onClick={() => props.action()}>
    {props.libelle}
  </button>
));

export const ChampSaisie = createComponentImplementation(
  ChampSaisieApi,
  ({props, accessibilityRef, validationErrorsRef}) => {
    const [local, setLocal] = useState('');
    const lie = props.valeur !== undefined;
    return (
      <label data-composant="ChampSaisie">
        <span>{props.libelle}</span>
        <input
          ref={accessibilityRef}
          value={lie ? (props.valeur ?? '') : local}
          // props.setValeur est injecté par le moteur : il écrit dans le modèle de données.
          onChange={e => (lie ? props.setValeur(e.target.value) : setLocal(e.target.value))}
        />
        {props.validationErrors?.length ? (
          <em ref={validationErrorsRef}>{props.validationErrors.join(' ')}</em>
        ) : null}
      </label>
    );
  },
);

// --- 3. Le catalogue ---
export const INSTRUCTIONS_NEUTRE =
  'Catalogue neutre d’essai. La racine est une Page ; elle contient des Texte, Bouton, ChampSaisie.';

export const catalogueNeutre = new Catalog(
  ID_CATALOGUE_NEUTRE,
  '1.0',
  [Page, Texte, Bouton, ChampSaisie],
  [RequiredV1Point0Implementation], // fonction `required` fournie par le paquet, pour les `@checks`
  {instructions: INSTRUCTIONS_NEUTRE, title: 'Catalogue neutre (essai étape 0)'},
);
