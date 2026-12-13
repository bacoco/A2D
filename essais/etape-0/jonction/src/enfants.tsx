// Lire les propriétés de ses ENFANTS depuis un composant parent (question 2, voie ii).
//
// Constaté par l'exécution (tests/q2-lecture-enfants.test.tsx) : `createComponentImplementation` ne donne au parent
// que des jetons opaques (`props.enfants = ['a2ui-n3', …]`). Mais l'entrée de catalogue a aussi un point
// d'entrée `view({node, buildChild})`, déclaré dans les types publics de @a2ui/react : `node.props` y contient
// les enfants sous forme de `ComponentNode`, dont les propriétés sont DÉJÀ RÉSOLUES (valeur liée → `ResolvedBinding`,
// action → fonction prête à appeler, liée à l'enfant). Tout ce qui est employé ici est exporté par les paquets :
// `useSignalValue`, `isComponentNode`, `effect`, `getValue`, `peekValue`, `ResolvedBinding`.
import {createContext, useContext, useMemo, useRef, useSyncExternalStore, type FC} from 'react';
import {effect, getValue, peekValue, isComponentNode, ResolvedBinding,
  type ComponentApi, type ComponentNode, type InferredComponentApiSchemaType, type ResolveA2uiProps} from '@a2ui/web_core';
import {createComponentImplementation, useSignalValue,
  type ReactA2uiComponentProps, type ReactComponentImplementation} from '@a2ui/react';

/** Un enfant vu par son parent : le jeton à passer à `buildChild`, son `id` A2UI, son type, ses propriétés résolues. */
export type Enfant = {jeton: string; id: string; type: string; props: Record<string, any>};

/** Remplace chaque `ResolvedBinding` par sa valeur courante ; garde les fonctions (actions) telles quelles. */
function aPlat(valeur: unknown): unknown {
  if (valeur instanceof ResolvedBinding) return aPlat(valeur.value);
  if (isComponentNode(valeur)) return valeur.id; // petit-enfant : on rend son jeton
  if (Array.isArray(valeur)) return valeur.map(aPlat);
  if (valeur && typeof valeur === 'object' && Object.getPrototypeOf(valeur) === Object.prototype)
    return Object.fromEntries(Object.entries(valeur).map(([c, v]) => [c, aPlat(v)]));
  return valeur;
}

/** Les enfants d'un nœud, relus à chaque changement des propriétés de l'un d'eux (mise à jour ciblée d'un enfant). */
export function useEnfants(node: ComponentNode, propriete = 'enfants'): Enfant[] {
  const props = useSignalValue(node.props);
  const noeuds = useMemo(
    () => (Array.isArray(props[propriete]) ? (props[propriete] as unknown[]).filter(isComponentNode) : []),
    [props, propriete]);
  const cache = useRef<unknown[]>([]);
  const {abonner, lire} = useMemo(() => ({
    abonner: (prevenir: () => void) => effect(() => { for (const n of noeuds) getValue(n.props); prevenir(); }),
    lire: () => {
      const courant = noeuds.map(n => peekValue(n.props));
      const meme = courant.length === cache.current.length && courant.every((p, i) => p === cache.current[i]);
      return meme ? cache.current : (cache.current = courant);
    },
  }), [noeuds]);
  const propsEnfants = useSyncExternalStore(abonner, lire);
  return useMemo(
    () => noeuds.map((n, i) => ({jeton: n.id, id: n.componentId, type: n.type, props: aPlat(propsEnfants[i]) as Record<string, any>})),
    [noeuds, propsEnfants]);
}

const ContexteEnfants = createContext<Enfant[]>([]);

type PropsParent<Api extends ComponentApi> =
  ReactA2uiComponentProps<ResolveA2uiProps<InferredComponentApiSchemaType<Api>>> & {enfants: Enfant[]};

/**
 * Comme `createComponentImplementation`, mais le rendu reçoit en plus `enfants` (propriétés résolues des enfants).
 * La fabrique officielle fait tout le reste (liaisons, setters, accessibilité) ; on ne remplace que `view`.
 */
export function creerComposantParent<Api extends ComponentApi>(api: Api, Rendu: FC<PropsParent<Api>>): ReactComponentImplementation {
  const base = createComponentImplementation(api, p => Rendu({...p, enfants: useContext(ContexteEnfants)} as PropsParent<Api>));
  const VueDeBase = base.view!;
  return {
    ...base,
    view: ({node, buildChild}) => (
      <ContexteEnfants.Provider value={useEnfants(node)}>
        <VueDeBase node={node} buildChild={buildChild} />
      </ContexteEnfants.Provider>
    ),
  };
}
