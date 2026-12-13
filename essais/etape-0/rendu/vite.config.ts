import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
import {serveurEssai} from './serveur-essai.ts';

// CIBLE=copilotkit : empaquette la page CopilotKit seule (comparaison de poids, question 7).
const page = process.env.CIBLE === 'copilotkit' ? 'copilotkit.html' : 'index.html';

export default defineConfig({
  plugins: [react(), serveurEssai()],
  server: {port: 5181, strictPort: true},
  build: {rollupOptions: {input: page}},
  test: {environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}']},
});
