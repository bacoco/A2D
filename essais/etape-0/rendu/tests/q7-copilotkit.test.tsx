// Question 7 : le même exemple minimal avec @copilotkit/a2ui-renderer 1.92.1.
// On n'utilise ICI que les exports de CopilotKit (il embarque sa propre copie de @a2ui/web_core, 0.15.0).
import {describe, test, expect} from 'vitest';
import {render, act, fireEvent} from '@testing-library/react';
import {z} from 'zod';
import {
  A2UIProvider, A2UIRenderer, useA2UIActions, useA2UIError, createCatalog, createReactComponent, Catalog, ChildListSchemaV1,
} from '@copilotkit/a2ui-renderer';
import {CAT, catalogue, ecran} from '../src/copilotkit/catalogue';

const journal = (titre: string, objet: unknown) => console.log(`${titre} : ${JSON.stringify(objet)}`);
const maj = (components: unknown[]) => [{version: '1.0', updateComponents: {surfaceId: 's', components}}];

// CopilotKit ne donne accès au moteur que par un hook : il faut un pont pour injecter de l'extérieur.
let pont: ReturnType<typeof useA2UIActions>;
let derniereErreur: string | null = null;
function Pont() {
  pont = useA2UIActions();
  derniereErreur = useA2UIError();
  return null;
}
async function monter(cat: unknown = catalogue) {
  const actions: any[] = [];
  const r = render(
    <A2UIProvider catalog={cat} onAction={m => void actions.push(m)}>
      <Pont />
      <A2UIRenderer surfaceId="s" />
    </A2UIProvider>,
  );
  await act(async () => {});
  return {...r, actions};
}
const injecter = (messages: unknown[]) => act(async () => { pont.processMessages(messages as never); });

describe('Q7 — @copilotkit/a2ui-renderer', () => {
  test('même exemple : création, données, action', async () => {
    const {container, actions} = await monter();
    await injecter(ecran);
    expect(container.querySelector('h1')!.textContent).toBe('Inscription');
    expect(container.querySelector('p')!.textContent).toBe('Bonjour');
    fireEvent.change(container.querySelector('input')!, {target: {value: 'Loïc'}});
    fireEvent.click(container.querySelector('button')!);
    await act(async () => {});
    journal('ACTION CopilotKit', actions[0]);
    // Forme propre à CopilotKit : {userAction: {...}} (pas l'enveloppe {version, action} du protocole 1.0).
    expect(actions[0].userAction).toMatchObject({name: 'envoyer', surfaceId: 's', sourceComponentId: 'b1', context: {nom: 'Loïc'}});
    expect(actions[0].action).toBeUndefined();
    journal('HTML CopilotKit', container.innerHTML);
  });

  test('mise à jour ciblée : le champ voisin garde son nœud et sa saisie', async () => {
    const {container} = await monter();
    await injecter(ecran);
    const libre = container.querySelectorAll('input')[1];
    fireEvent.change(libre, {target: {value: 'saisie en cours'}});
    await injecter(maj([{id: 't1', component: 'Texte', texte: 'après'}]));
    expect(container.querySelector('p')!.textContent).toBe('après');
    expect(container.querySelectorAll('input')[1]).toBe(libre);
    expect(libre.value).toBe('saisie en cours');
  });

  test('erreurs : pas d’enveloppe du protocole ; une chaîne par useA2UIError et un console.warn', async () => {
    const {container} = await monter();
    await injecter(ecran);
    await injecter(maj([{id: 't1', component: 'Texte', texte: 42}]));
    journal('ERREUR CopilotKit (propriété invalide)', {useA2UIError: derniereErreur, alerte: container.querySelector('[role=alert]')?.textContent});
    expect(derniereErreur).toContain('Validation failed');
    // Composant inconnu : le moteur est créé SANS validationConfig et A2UIProvider n'offre aucun réglage.
    await injecter(maj([{id: 't1', component: 'Carrousel'}]));
    journal('ERREUR CopilotKit (composant inconnu)', {useA2UIError: derniereErreur, alerte: container.querySelector('[role=alert]')?.textContent, html: container.innerHTML.slice(0, 300)});
    expect(derniereErreur).toBeNull(); // accepté sans erreur
  });

  test('createCatalog ne transmet ni allowedParents ni allowedChildren ni instructions', async () => {
    const page = catalogue.components.get('Page') as any;
    expect(page.allowedParents).toBeUndefined();
    expect((catalogue as any).instructions).toBeUndefined();
    // Contournement : construire le catalogue à la main avec les exports createReactComponent + Catalog.
    const Feuille = createReactComponent({name: 'Feuille', schema: z.object({}).strict(), allowedParents: ['Bloc']} as never, () => <i>feuille</i>);
    const Racine = createReactComponent({name: 'Racine', schema: z.object({enfants: ChildListSchemaV1}).strict()} as never,
      ({props, buildChild}: any) => <main>{props.enfants.map((id: string) => <div key={id}>{buildChild(id)}</div>)}</main>);
    journal('createReactComponent garde allowedParents ?', {allowedParents: (Feuille as any).allowedParents});
    const manuel = new Catalog(CAT, '1.0', [Racine, Feuille], []);
    const {container} = await monter(manuel);
    await injecter([
      {version: '1.0', createSurface: {surfaceId: 's', catalogId: CAT}},
      ...maj([{id: 'root', component: 'Racine', enfants: ['f']}, {id: 'f', component: 'Feuille'}]),
    ]);
    journal('Feuille hors Bloc (CopilotKit, catalogue manuel)', {useA2UIError: derniereErreur, affichee: !!container.querySelector('i')});
    // Constaté : la règle n'est PAS appliquée (createReactComponent ne garde pas allowedParents).
    expect((Feuille as any).allowedParents).toBeUndefined();
    expect(derniereErreur).toBeNull();
    expect(container.querySelector('i')).not.toBeNull();
  });

  test('v0.9 par défaut : createCatalog sans option vise 0.9 et un identifiant générique', () => {
    const c = createCatalog({Texte: {props: z.object({texte: z.string()})}}, {Texte: ({props}: any) => <p>{props.texte}</p>} as never);
    expect(c.protocolVersion).toBe('0.9');
    expect(c.id).toBe('copilotkit://custom-catalog');
    expect(catalogue.protocolVersion).toBe('1.0');
  });
});
