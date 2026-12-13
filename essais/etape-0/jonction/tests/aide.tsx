import {render, act} from '@testing-library/react';
import {MessageProcessor, STRICT_VALIDATION, type Catalog} from '@a2ui/web_core';
import type {ReactCatalogComponent} from '@a2ui/react';
import {Surfaces} from '../src/Surfaces';
import {catalogueDsfr} from '../src/dsfr/catalogue-dsfr';
import {ecran} from '../src/ecran';

export type Enveloppe = Record<string, any>;

/** Un moteur réglé comme dans l'application, monté dans jsdom ; `sortants` reçoit les enveloppes `action` et `error`. */
export async function monter(catalogues: Catalog<any, any>[] = [catalogueDsfr], messages: unknown[] | null = ecran()) {
  const sortants: Enveloppe[] = [];
  const moteur = new MessageProcessor<ReactCatalogComponent>(catalogues, undefined, {
    validationConfig: {...STRICT_VALIDATION, allowOrphanComponents: true},
    outboundListener: m => void sortants.push(m as Enveloppe),
    unifiedOutbound: true,
    reportErrorsOnly: true,
  });
  const r = render(<Surfaces processor={moteur} />);
  await act(async () => {});
  if (messages) await injecter(moteur, messages);
  return {moteur, sortants, ...r};
}

/** Injecte des messages « de l'extérieur » : un simple appel, hors de tout composant React. */
export async function injecter(moteur: MessageProcessor<any>, messages: unknown) {
  await act(async () => {
    moteur.processMessages(messages as never);
  });
}

export const sansHorodatage = (e: Enveloppe) => JSON.parse(JSON.stringify(e, (c, v) => (c === 'timestamp' ? undefined : v)));
export const hotes = (racine: Element) => [...racine.querySelectorAll('*')].map(e => e.tagName.toLowerCase()).filter(t => t.startsWith('a2ui-'));
export const bouton = (racine: Element, libelle: string) =>
  [...racine.querySelectorAll('button')].find(b => b.textContent === libelle) as HTMLButtonElement;
