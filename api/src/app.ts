import Fastify from 'fastify';
import { ZodError } from 'zod';
import { AppError } from './lib/errors.js';
import { applicationsRoutes } from './routes/applications.js';
import { companiesRoutes } from './routes/companies.js';
import { notesRoutes } from './routes/notes.js';

// On construit l'application dans une fonction séparée de server.ts :
// les tests pourront créer une app et l'appeler sans ouvrir de port réseau.
export async function buildApp(options: { logger?: boolean } = {}) {
  // Les tests désactivent les logs pour garder une sortie lisible
  const app = Fastify({ logger: options.logger ?? true });

  // Toutes les erreurs passent ici et ressortent au format de docs/api.md
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Données invalides',
          details: error.issues.map((issue) => ({
            field: issue.path.map(String).join('.'),
            issue: issue.message,
          })),
        },
      });
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message, details: error.details },
      });
    }

    // Erreurs de Fastify lui-même (JSON mal formé, etc.)
    if (error.statusCode && error.statusCode < 500) {
      return reply.status(error.statusCode).send({
        error: { code: error.code ?? 'BAD_REQUEST', message: error.message },
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'Erreur serveur' },
    });
  });

  app.get('/api/health', async () => ({ status: 'ok' }));

  await app.register(companiesRoutes, { prefix: '/api' });
  await app.register(applicationsRoutes, { prefix: '/api' });
  await app.register(notesRoutes, { prefix: '/api' });

  return app;
}
