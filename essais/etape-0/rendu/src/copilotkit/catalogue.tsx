// Le catalogue neutre refait avec @copilotkit/a2ui-renderer 1.92.1 (question 7).
// Uniquement des exports de CopilotKit : il embarque sa propre copie de @a2ui/web_core (0.15.0).
import {useState} from 'react';
import {z} from 'zod';
import {createCatalog, DynamicStringSchemaV1, ActionSchemaV1, ChildListSchemaV1} from '@copilotkit/a2ui-renderer';

export const CAT = 'https://a2dsfr.example/catalogues/neutre-copilotkit/v1/catalogue.json';

// --- Le même catalogue neutre, à la façon CopilotKit : définitions + rendus ---
export const definitions = {
  Page: {description: 'Racine', props: z.object({titre: DynamicStringSchemaV1.optional(), enfants: ChildListSchemaV1}).strict()},
  Texte: {props: z.object({texte: DynamicStringSchemaV1}).strict()},
  Bouton: {props: z.object({libelle: DynamicStringSchemaV1, action: ActionSchemaV1}).strict()},
  ChampSaisie: {props: z.object({libelle: DynamicStringSchemaV1, valeur: DynamicStringSchemaV1.optional()}).strict()},
};
export const catalogue = createCatalog(definitions, {
  Page: ({props, children}) => (
    <main>
      {props.titre ? <h1>{props.titre as string}</h1> : null}
      {(props.enfants as unknown[]).map(e => {
        const enfant = typeof e === 'string' ? {id: e, basePath: undefined} : (e as {id: string; basePath?: string});
        return <div key={enfant.id}>{children(enfant.id, enfant.basePath)}</div>;
      })}
    </main>
  ),
  Texte: ({props}) => <p>{props.texte as string}</p>,
  Bouton: ({props}) => <button onClick={() => (props.action as () => void)()}>{props.libelle as string}</button>,
  ChampSaisie: ({props}) => {
    const [local, setLocal] = useState('');
    const lie = props.valeur !== undefined;
    return (
      <label>
        <span>{props.libelle as string}</span>
        <input value={lie ? (props.valeur as string) : local}
          onChange={e => (lie ? (props as any).setValeur(e.target.value) : setLocal(e.target.value))} />
      </label>
    );
  },
}, {catalogId: CAT, protocolVersion: '1.0'});

export const ecran = [
  {version: '1.0', createSurface: {surfaceId: 's', catalogId: CAT}},
  {version: '1.0', updateComponents: {surfaceId: 's', components: [
    {id: 'root', component: 'Page', titre: 'Inscription', enfants: ['t1', 'c1', 'b1', 'c2']},
    {id: 't1', component: 'Texte', texte: {'@path': '/message'}},
    {id: 'c1', component: 'ChampSaisie', libelle: 'Nom', valeur: {'@path': '/nom'}},
    {id: 'b1', component: 'Bouton', libelle: 'Envoyer', action: {event: {name: 'envoyer', context: {nom: {'@path': '/nom'}}}}},
    {id: 'c2', component: 'ChampSaisie', libelle: 'Libre'},
  ]}},
  {version: '1.0', updateDataModel: {surfaceId: 's', path: '/', value: {message: 'Bonjour', nom: 'Ada'}}},
];
