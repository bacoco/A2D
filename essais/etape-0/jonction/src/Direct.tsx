// Le MÊME écran que ./ecran.ts, écrit directement en JSX react-dsfr, sans A2UI : c'est la référence des mesures.
import {useState} from 'react';
import {fr} from '@codegouvfr/react-dsfr';
import {Button} from '@codegouvfr/react-dsfr/Button';
import {ButtonsGroup} from '@codegouvfr/react-dsfr/ButtonsGroup';
import {Input} from '@codegouvfr/react-dsfr/Input';
import {Tabs} from '@codegouvfr/react-dsfr/Tabs';
import {Table} from '@codegouvfr/react-dsfr/Table';
import {Alert} from '@codegouvfr/react-dsfr/Alert';
import {Card} from '@codegouvfr/react-dsfr/Card';
import {Breadcrumb} from '@codegouvfr/react-dsfr/Breadcrumb';
import {COMPOSANTS, DONNEES} from './ecran';

const HTML_LIBRE = (COMPOSANTS.find(c => c.id === 'libre') as {html: string}).html;

export function Direct() {
  const [nom, setNom] = useState(DONNEES.nom);
  const [note, setNote] = useState('');
  return (
    <main className={fr.cx('fr-container', 'fr-my-4w')}>
      <Breadcrumb
        segments={[{label: 'Accueil', linkProps: {href: '#accueil'}}, {label: 'Dossiers', linkProps: {href: '#dossiers'}}]}
        currentPageLabel="Dossier 2026-001"
      />
      <h1 className={fr.cx('fr-h1')}>Suivi du dossier</h1>
      <p className={fr.cx('fr-text--lead')}>{DONNEES.message}</p>
      <Alert severity="info" title="Pièce attendue" description="Un justificatif de domicile est attendu." />
      <div className={fr.cx('fr-grid-row', 'fr-grid-row--gutters')}>
        <div className={fr.cx('fr-col-4')}>
          <Input
            label="Nom du demandeur"
            hintText="Tel qu’il figure sur la pièce d’identité"
            nativeInputProps={{value: nom, onChange: e => setNom(e.target.value)}}
          />
        </div>
        <div className={fr.cx('fr-col-8')}>
          <Card title="Notice du formulaire" desc="Comment remplir la demande." linkProps={{href: '#notice'}} enlargeLink />
        </div>
      </div>
      <ButtonsGroup
        inlineLayoutWhen="always"
        alignment="left"
        buttons={[
          {children: 'Valider', priority: 'primary', onClick: () => {}},
          {children: 'Enregistrer le brouillon', priority: 'secondary', onClick: () => {}},
          {children: 'Annuler', priority: 'tertiary', onClick: () => {}},
        ]}
      />
      <Button priority="primary" onClick={() => {}}>Bouton seul</Button>
      <Tabs
        tabs={[
          {
            label: 'Pièces',
            content: (
              <>
                <p>Pièces reçues à ce jour.</p>
                <Table
                  caption="Pièces du dossier"
                  headers={['Nº', 'Pièce', 'État']}
                  data={[['1', 'Pièce d’identité', 'Reçue'], ['2', 'Justificatif de domicile', 'Attendue'], ['3', 'Demandeur', nom]]}
                />
              </>
            ),
          },
          {
            label: 'Historique',
            content: (
              <>
                <p>Dossier créé le 2 décembre 2026.</p>
                <Input label="Note" nativeInputProps={{value: note, onChange: e => setNote(e.target.value)}} />
              </>
            ),
          },
        ]}
      />
      <div data-composant="Libre" dangerouslySetInnerHTML={{__html: HTML_LIBRE}} />
    </main>
  );
}
