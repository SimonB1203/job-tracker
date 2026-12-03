import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './test/config.ts';

export default defineConfig({
  test: {
    // Une seule fois avant tous les tests : crée la base de test et applique les migrations
    globalSetup: ['./test/global-setup.ts'],
    // Avant chaque fichier de test : vide la base avant chaque test
    setupFiles: ['./test/setup.ts'],
    // L'API se connecte à la base de test au lieu de celle du .env
    env: { DATABASE_URL: TEST_DATABASE_URL },
    // Les fichiers partagent la même base : on les exécute l'un après l'autre
    fileParallelism: false,
  },
});
