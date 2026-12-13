// Page minimale CopilotKit : sert à comparer le poids du paquet une fois empaqueté.
import {useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {A2UIProvider, A2UIRenderer, useA2UIActions} from '@copilotkit/a2ui-renderer';
import {catalogue, ecran} from './catalogue';

function Amorce() {
  const {processMessages} = useA2UIActions();
  useEffect(() => processMessages(ecran), [processMessages]);
  return null;
}

createRoot(document.getElementById('racine')!).render(
  <A2UIProvider catalog={catalogue} onAction={m => console.log('action', JSON.stringify(m))}>
    <Amorce />
    <A2UIRenderer surfaceId="s" />
  </A2UIProvider>,
);
