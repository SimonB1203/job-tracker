import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Les adresses publiques des Codespaces (*.app.github.dev) doivent être autorisées
    allowedHosts: ['.app.github.dev'],
    // Les appels à /api sont redirigés vers l'API Fastify : pour le navigateur,
    // front et API ont la même origine, donc le cookie de session fonctionne sans CORS.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
