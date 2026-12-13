import {createRoot} from 'react-dom/client';
import {startReactDsfr} from '@codegouvfr/react-dsfr/spa';
import App from './App';

// Établi par le chantier « dsfr » : cet appel charge lui-même le JavaScript du DSFR (import dynamique).
startReactDsfr({defaultColorScheme: 'light'});

createRoot(document.getElementById('root')!).render(<App />);
