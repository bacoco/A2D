// Question 1 : ce qu'un composant React de catalogue reçoit réellement.
import {describe, test, expect} from 'vitest';
import {z} from 'zod';
import {Catalog} from '@a2ui/web_core';
import {CommonSchemas} from '@a2ui/web_core/v1_0';
import {createComponentImplementation, createBinderlessComponentImplementation} from '@a2ui/react';
import {Page, Texte, Bouton, ChampSaisie} from '../src/catalogue-neutre';
import {CAT, STRICT, ecran, maj, moteur, monter, injecter} from './aide';

const journal = (titre: string, objet: unknown) => console.log(`${titre} : ${JSON.stringify(objet)}`);

describe('Q1 — catalogue sur mesure et composants React', () => {
  test('une entrée de catalogue = un contrat {name, schema, allowedParents…} + deux rendus (render, view)', () => {
    journal('CLÉS d’une implémentation', Object.keys(Page));
    expect(Page.name).toBe('Page');
    expect(Page.allowedParents).toEqual(['Surface']);
    expect(typeof Page.render).toBe('function');
    expect(typeof Page.view).toBe('function');
  });

  test('props reçues : valeurs RÉSOLUES, setters injectés, action = fonction, enfants = identifiants', async () => {
    const vues: Record<string, unknown> = {};
    const decrire = (props: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(props).map(([k, v]) => [k, typeof v === 'function' ? 'fonction' : v]));
    const Espion = (nom: string, api: any) => createComponentImplementation(api, ({props}: any) => {
      vues[nom] = decrire(props);
      return null;
    });
    const cat = new Catalog(CAT, '1.0', [
      Espion('Page', {name: 'Page', schema: Page.schema}),
      Espion('Texte', {name: 'Texte', schema: Texte.schema}),
      Espion('Bouton', {name: 'Bouton', schema: Bouton.schema}),
      Espion('ChampSaisie', {name: 'ChampSaisie', schema: ChampSaisie.schema}),
    ], []);
    const p = moteur({validationConfig: STRICT}, [cat]);
    await monter(p);
    await injecter(p, ecran());
    // Seule la racine est rendue ici (l'espion ne rend pas ses enfants) : on la lit, puis on lit les autres un par un.
    journal('PROPS Page', vues.Page);
    // Constaté : les enfants arrivent comme des JETONS opaques (« a2ui-n2 »…), pas comme les id du message.
    // Ils ne servent qu'à être passés à buildChild.
    const page = vues.Page as {titre: string; setTitre: string; enfants: string[]};
    expect(page).toMatchObject({titre: 'Inscription', setTitre: 'fonction'});
    expect(page.enfants).toHaveLength(3);
    for (const jeton of page.enfants) expect(jeton).toMatch(/^a2ui-n\d+$/);
  });

  test('props des feuilles (liaison @path résolue, setValeur, action prête à appeler)', async () => {
    const vues: Record<string, unknown> = {};
    const decrire = (props: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(props).map(([k, v]) => [k, typeof v === 'function' ? 'fonction' : v]));
    const espionner = (impl: any) => createComponentImplementation({name: impl.name, schema: impl.schema}, ({props}: any) => {
      vues[impl.name] = decrire(props);
      return null;
    });
    const cat = new Catalog(CAT, '1.0', [Page, espionner(Texte), espionner(Bouton), espionner(ChampSaisie)], []);
    const p = moteur({validationConfig: STRICT}, [cat]);
    await monter(p);
    await injecter(p, ecran());
    journal('PROPS feuilles', vues);
    expect(vues.Texte).toEqual({texte: 'Bonjour', setTexte: 'fonction'});
    // (isValid et validationErrors n'apparaissent que si le message porte des `@checks` : voir q5.)
    expect(vues.ChampSaisie).toEqual({libelle: 'Nom', setLibelle: 'fonction', valeur: 'Ada', setValeur: 'fonction'});
    expect(vues.Bouton).toEqual({libelle: 'Envoyer', setLibelle: 'fonction', action: 'fonction'});
  });

  test('liste liée aux données : ChildList {componentId, path} → un enfant {id, basePath} par élément', async () => {
    const p = moteur({validationConfig: STRICT});
    const {container} = await monter(p);
    await injecter(p, [
      {version: '1.0', createSurface: {surfaceId: 's', catalogId: CAT}},
      {version: '1.0', updateComponents: {surfaceId: 's', components: [
        {id: 'root', component: 'Page', enfants: {componentId: 'ligne', path: '/personnes'}},
        {id: 'ligne', component: 'Texte', texte: {'@path': 'nom'}}, // chemin RELATIF à l'élément
      ]}},
      {version: '1.0', updateDataModel: {surfaceId: 's', path: '/personnes', value: [{nom: 'Ada'}, {nom: 'Grace'}]}},
    ]);
    expect([...container.querySelectorAll('p')].map(e => e.textContent)).toEqual(['Ada', 'Grace']);
    await injecter(p, [{version: '1.0', updateDataModel: {surfaceId: 's', path: '/personnes/2', value: {nom: 'Margaret'}}}]);
    expect([...container.querySelectorAll('p')].map(e => e.textContent)).toEqual(['Ada', 'Grace', 'Margaret']);
  });

  test('chaque composant est enveloppé dans un élément hôte <a2ui-react-nom> : le sélecteur CSS « > » ne traverse pas', async () => {
    const p = moteur({validationConfig: STRICT});
    const {container} = await monter(p);
    await injecter(p, ecran());
    journal('DOM', container.innerHTML);
    const hote = container.querySelector('p')!.parentElement as HTMLElement;
    // Constaté : le nom de l'hôte porte un suffixe (-2, -3…) dès que plusieurs implémentations
    // de même nom existent dans la page (ici, celles des tests précédents) : ne pas s'appuyer dessus en CSS.
    expect(hote.tagName.toLowerCase()).toMatch(/^a2ui-react-texte(-\d+)?$/);
    expect(hote.style.display).toBe('contents');
    expect(container.querySelector('main > div > p')).toBeNull(); // l'hôte s'intercale
    expect(container.querySelector('main p')).not.toBeNull(); // le sélecteur descendant, lui, passe
    // L'hôte ne porte pas l'id du composant.
    expect(hote.getAttributeNames()).toEqual(['style']);
  });

  test('retrouver l’id A2UI d’un composant dans le DOM : par `context` (déprécié) ou en décorant `view` (node.componentId)', async () => {
    const ParContexte = createComponentImplementation({name: 'Texte', schema: Texte.schema}, ({props, context}) => (
      <p data-id-par-contexte={context.componentModel.id}>{props.texte}</p>
    ));
    // Décorateur générique, hors du module de design : marque n'importe quelle implémentation.
    const marquer = <T extends {view?: any}>(impl: T): T => ({
      ...impl,
      view: ({node, buildChild}: any) => <span data-a2ui-id={node.componentId}><impl.view node={node} buildChild={buildChild} /></span>,
    });
    const cat = new Catalog(CAT, '1.0', [Page, ParContexte, marquer(Bouton), ChampSaisie], []);
    const p = moteur({validationConfig: STRICT}, [cat]);
    const {container} = await monter(p);
    await injecter(p, ecran());
    expect(container.querySelector('p')!.getAttribute('data-id-par-contexte')).toBe('t1');
    expect(container.querySelector('[data-a2ui-id="b1"] button')!.textContent).toBe('Envoyer');
  });

  test('variante sans liaison automatique : createBinderlessComponentImplementation reçoit le contexte brut', async () => {
    let brut: unknown;
    const Brut = createBinderlessComponentImplementation(
      {name: 'Texte', schema: z.object({texte: CommonSchemas.DynamicString}).strict()},
      ({context}) => {
        brut = context.componentModel.properties;
        return <p>brut</p>;
      },
    );
    const p = moteur({validationConfig: STRICT}, [new Catalog(CAT, '1.0', [Page, Brut, Bouton, ChampSaisie], [])]);
    await monter(p);
    await injecter(p, ecran());
    expect(brut).toEqual({texte: {'@path': '/message'}}); // non résolu
  });
});
