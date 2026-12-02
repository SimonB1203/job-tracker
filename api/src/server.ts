import { buildApp } from './app.js';

const app = await buildApp();
const port = Number(process.env.PORT ?? 3000);

try {
  // 0.0.0.0 : nécessaire pour être joignable depuis l'extérieur du conteneur (Codespaces)
  await app.listen({ port, host: '0.0.0.0' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
