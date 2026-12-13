// Trois vues, choisies par ?vue= : « direct » (JSX react-dsfr), « a2ui » (messages A2UI → @a2ui/react → react-dsfr,
// parades retenues), « variantes » (mêmes messages, Grille sans parade et GroupeBoutons en enveloppe).
// Le bandeau est le même partout pour que les mesures soient comparables.
import {useEffect, useState} from 'react';
import {creerMoteur, type Sortant} from './moteur';
import {Surfaces} from './Surfaces';
import {Direct} from './Direct';
import {catalogueDsfr} from './dsfr/catalogue-dsfr';
import {catalogueVariantes} from './dsfr/catalogue-variantes';
import {ecran, maj, MAJ_ALERTE, MAJ_BOUTON, MAJ_ONGLET_TEXTE, AJOUT_ONGLET} from './ecran';

const VUES = ['direct', 'a2ui', 'variantes'] as const;
type Vue = (typeof VUES)[number];
const vue = (new URLSearchParams(location.search).get('vue') ?? 'a2ui') as Vue;

// Un Libre ajouté APRÈS le premier affichage : script et attribut on… injectés, accordéon en HTML brut.
const AJOUT_LIBRE = maj([
  {id: 'root', component: 'Page', enfants: ['fil', 'titre', 'chapeau', 'alerte', 'grille', 'groupe', 'seul', 'onglets', 'libre', 'libre2']},
  {id: 'libre2', component: 'Libre', html:
    '<p class="fr-text--sm" onclick="window.__injection = \'onclick\'">Fragment ajouté après coup.</p>' +
    '<script>window.__injection = "script"</script>' +
    '<img src="x" onerror="window.__injection = \'onerror\'" alt="">' +
    '<a class="fr-link" href="javascript:window.__injection=\'href\'">lien piégé</a>' +
    '<section class="fr-accordion"><h3 class="fr-accordion__title">' +
    '<button type="button" class="fr-accordion__btn" aria-expanded="false" aria-controls="libre2-accordeon">Accordéon ajouté après coup</button></h3>' +
    '<div class="fr-collapse" id="libre2-accordeon"><p>Contenu du second accordéon.</p></div></section>'},
]);
const ESSAIS: Record<string, unknown[]> = {
  'maj-alerte': MAJ_ALERTE, 'maj-bouton': MAJ_BOUTON, 'maj-onglet-texte': MAJ_ONGLET_TEXTE,
  'ajout-onglet': AJOUT_ONGLET, 'ajout-libre': AJOUT_LIBRE,
  'invalide': maj([{id: 'titre', component: 'Carrousel'}]),
};

function VueA2ui() {
  const [sortants, setSortants] = useState<Sortant[]>([]);
  const [moteur] = useState(() => {
    const catalogue = vue === 'variantes' ? catalogueVariantes : catalogueDsfr;
    const m = creerMoteur([catalogue], message => setSortants(s => [...s, message]));
    // Les messages arrivent « de l'extérieur » : un simple appel, comme le ferait un transport.
    m.processMessages(ecran() as never);
    return m;
  });
  useEffect(() => {
    Object.assign(window, {__a2ui: {moteur, injecter: (messages: unknown[]) => moteur.processMessages(messages as never)}});
  }, [moteur]);
  return (
    <>
      <Surfaces processor={moteur} />
      <div id="essais" style={{font: '13px system-ui', padding: 12, borderTop: '1px solid #999'}}>
        {Object.keys(ESSAIS).map(nom => (
          <button key={nom} id={nom} type="button" onClick={() => moteur.processMessages(ESSAIS[nom] as never)}>{nom}</button>
        ))}
        <pre id="sortants" style={{whiteSpace: 'pre-wrap', wordBreak: 'break-all'}}>{JSON.stringify(sortants)}</pre>
      </div>
    </>
  );
}

export default function App() {
  return (
    <>
      <nav id="bandeau">
        Essai de jonction (projet non officiel) — vue « {vue} » :{' '}
        {VUES.map(v => <a key={v} href={`?vue=${v}`}>{v}</a>)}
      </nav>
      {vue === 'direct' ? <Direct /> : <VueA2ui />}
    </>
  );
}
