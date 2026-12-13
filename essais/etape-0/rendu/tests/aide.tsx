import {render, act} from '@testing-library/react';
import {MessageProcessor, STRICT_VALIDATION, type MessageProcessorOptions, type ActionListener} from '@a2ui/web_core';
import type {ReactCatalogComponent} from '@a2ui/react';
import {Surfaces} from '../src/Surfaces';
import {catalogueNeutre, ID_CATALOGUE_NEUTRE} from '../src/catalogue-neutre';

export const CAT = ID_CATALOGUE_NEUTRE;
export const STRICT = STRICT_VALIDATION;

/** Messages A2UI 1.0 d'un petit écran : Page > Texte t1, ChampSaisie c1, Bouton b1. */
export const ecran = (surfaceId = 's', catalogId: string = CAT) => [
  {version: '1.0', createSurface: {surfaceId, catalogId}},
  {version: '1.0', updateComponents: {surfaceId, components: [
    {id: 'root', component: 'Page', titre: 'Inscription', enfants: ['t1', 'c1', 'b1']},
    {id: 't1', component: 'Texte', texte: {'@path': '/message'}},
    {id: 'c1', component: 'ChampSaisie', libelle: 'Nom', valeur: {'@path': '/nom'}},
    {id: 'b1', component: 'Bouton', libelle: 'Envoyer', action: {event: {name: 'envoyer', context: {nom: {'@path': '/nom'}, fixe: 7}}}},
  ]}},
  {version: '1.0', updateDataModel: {surfaceId, path: '/', value: {message: 'Bonjour', nom: 'Ada'}}},
];

export const maj = (components: unknown[], surfaceId = 's') => [{version: '1.0', updateComponents: {surfaceId, components}}];

export function moteur(options?: MessageProcessorOptions, catalogues: any[] = [catalogueNeutre], surAction?: ActionListener) {
  return new MessageProcessor<ReactCatalogComponent>(catalogues, surAction, options);
}

/** Monte toutes les surfaces du moteur dans jsdom. */
export async function monter(p: MessageProcessor<ReactCatalogComponent>) {
  const r = render(<Surfaces processor={p} />);
  await act(async () => {});
  return r;
}

/** Injecte des messages « de l'extérieur » : un simple appel, hors de tout composant React. */
export async function injecter(p: MessageProcessor<any>, messages: unknown) {
  await act(async () => {
    p.processMessages(messages as never);
  });
}

export const etat = (p: MessageProcessor<any>, surfaceId = 's') =>
  [...(p.getSurface(surfaceId)?.componentsModel.entries ?? [])].map(([id, c]) => ({id, type: c.type, ...c.properties}));
