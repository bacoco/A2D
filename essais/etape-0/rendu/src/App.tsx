import {useEffect, useState} from 'react';
import {creerMoteur, type Sortant} from './moteur';
import {Surfaces} from './Surfaces';

type Ligne = {sens: 'reçu' | 'envoyé' | 'local'; texte: string};

export default function App() {
  const [journal, setJournal] = useState<Ligne[]>([]);
  const noter = (sens: Ligne['sens'], objet: unknown) =>
    setJournal(j => [...j.slice(-30), {sens, texte: JSON.stringify(objet)}]);

  // Le moteur vit hors du cycle de rendu de React : on le crée une fois.
  const [moteur] = useState(() =>
    creerMoteur((message: Sortant) => {
      noter('envoyé', message);
      // Action (ou erreur) → serveur d'essai.
      void fetch('/action', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(message)});
    }),
  );

  // Injection depuis l'extérieur : chaque événement SSE porte un tableau de messages A2UI.
  useEffect(() => {
    const flux = new EventSource('/flux');
    flux.onmessage = e => {
      const messages = JSON.parse(e.data);
      noter('reçu', messages);
      moteur.processMessages(messages);
    };
    return () => flux.close();
  }, [moteur]);

  const injecter = (messages: unknown[]) => {
    noter('local', messages);
    moteur.processMessages(messages as never);
  };

  return (
    <div className="essai">
      <section className="surfaces" aria-label="Surfaces A2UI">
        <Surfaces processor={moteur} />
      </section>
      <aside>
        <h2>Essais locaux (sans serveur)</h2>
        <button
          id="maj-t1"
          onClick={() =>
            injecter([
              {version: '1.0', updateComponents: {surfaceId: 'a', components: [{id: 't1', component: 'Texte', texte: `Texte t1 remplacé seul à ${new Date().toLocaleTimeString('fr-FR')}`}]}},
            ])
          }
        >
          Remplacer le seul composant t1 (surface a)
        </button>
        <button
          id="invalide"
          onClick={() =>
            injecter([{version: '1.0', updateComponents: {surfaceId: 'a', components: [{id: 't1', component: 'Carrousel'}]}}])
          }
        >
          Envoyer un composant inconnu
        </button>
        <h2>Journal</h2>
        <ol id="journal">
          {journal.map((l, i) => (
            <li key={i} data-sens={l.sens}>
              <b>{l.sens}</b> <code>{l.texte}</code>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
