// Question 3 : injecter des messages depuis l'extérieur, recevoir les actions.
import {describe, test, expect} from 'vitest';
import {fireEvent, act} from '@testing-library/react';
import {CAT, STRICT, ecran, maj, moteur, monter, injecter} from './aide';

describe('Q3 — injection de messages', () => {
  test('des messages injectés APRÈS le montage, hors de React, mettent le DOM à jour', async () => {
    const p = moteur({validationConfig: STRICT});
    const {container} = await monter(p);
    expect(container.querySelector('[data-surface]')).toBeNull(); // rien tant qu'aucun message

    await injecter(p, ecran()); // tableau de messages
    expect(container.querySelector('[data-surface="s"] h1')!.textContent).toBe('Inscription');
    expect(container.querySelector('p')!.textContent).toBe('Bonjour');
    expect(container.querySelector('input')!.value).toBe('Ada');

    await injecter(p, maj([{id: 't1', component: 'Texte', texte: 'Texte remplacé'}])[0]); // un message seul
    expect(container.querySelector('p')!.textContent).toBe('Texte remplacé');

    await injecter(p, {messages: [{version: '1.0', updateDataModel: {surfaceId: 's', path: '/nom', value: 'Grace'}}]}); // enveloppe {messages}
    expect(container.querySelector('input')!.value).toBe('Grace');

    await injecter(p, [{version: '1.0', deleteSurface: {surfaceId: 's'}}]);
    expect(container.querySelector('[data-surface]')).toBeNull();
  });

  test('1.0 : createSurface peut porter composants et données d’un coup', async () => {
    const p = moteur({validationConfig: STRICT});
    const {container} = await monter(p);
    await injecter(p, [{version: '1.0', createSurface: {surfaceId: 'u', catalogId: CAT,
      components: [{id: 'root', component: 'Page', enfants: ['t']}, {id: 't', component: 'Texte', texte: {'@path': '/m'}}],
      dataModel: {m: 'tout en un message'}}}]);
    expect(container.querySelector('p')!.textContent).toBe('tout en un message');
  });
});

describe('Q3 — réception des actions', () => {
  test('un clic émet {name, surfaceId, sourceComponentId, context} sur les trois canaux', async () => {
    const parConstructeur: any[] = [];
    const parSurface: any[] = [];
    const parEnveloppe: any[] = [];
    const p = moteur(
      {validationConfig: STRICT, outboundListener: m => void parEnveloppe.push(m), unifiedOutbound: true},
      undefined,
      a => void parConstructeur.push(a), // 2e argument du constructeur
    );
    p.onSurfaceCreated(s => s.onAction.subscribe(a => void parSurface.push(a)));
    const {container} = await monter(p);
    await injecter(p, ecran());

    // La personne tape dans le champ lié à /nom : la valeur part dans le contexte de l'action.
    fireEvent.change(container.querySelector('input')!, {target: {value: 'Loïc'}});
    expect(p.getSurface('s')!.dataModel.get('/nom')).toBe('Loïc'); // liaison dans les deux sens
    fireEvent.click(container.querySelector('button')!);
    await act(async () => {});

    const attendu = {name: 'envoyer', surfaceId: 's', sourceComponentId: 'b1', context: {nom: 'Loïc', fixe: 7}};
    expect(parConstructeur).toHaveLength(1);
    expect(parConstructeur[0]).toMatchObject(attendu);
    expect(typeof parConstructeur[0].timestamp).toBe('string');
    expect(parSurface[0]).toMatchObject(attendu);
    // Canal « protocole » : l'enveloppe à renvoyer telle quelle à l'agent.
    expect(parEnveloppe).toHaveLength(1);
    expect(parEnveloppe[0]).toMatchObject({version: '1.0', action: attendu});
    console.log('ENVELOPPE ACTION :', JSON.stringify(parEnveloppe[0]));
  });
});
