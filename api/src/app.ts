import Fastify from 'fastify';
import type { FastifyError } from 'fastify';
import cookie from '@fastify/cookie';
import { ZodError } from 'zod';
import { SESSION_COOKIE, sessionCookieOptions, validateSession } from './lib/auth.js';
import { AppError, unauthorized } from './lib/errors.js';
import { applicationsRoutes } from './routes/applications.js';
import { authRoutes } from './routes/auth.js';
import { companiesRoutes } from './routes/companies.js';
import { notesRoutes } from './routes/notes.js';

// Fastify 5 type l'erreur reçue par setErrorHandler en `unknown` (on peut lancer n'importe quoi
// en JavaScript) : on vérifie que c'est bien une erreur de Fastify avant de lire statusCode.
function isFastifyError(error: unknown): error is FastifyError {
  return error instanceof Error && 'statusCode' in error;
}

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
    if (isFastifyError(error) && error.statusCode && error.statusCode < 500) {
      return reply.status(error.statusCode).send({
        error: { code: error.code ?? 'BAD_REQUEST', message: error.message },
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'Erreur serveur' },
    });
  });

  // ─── Authentification ────────────────────────────────────────────────────

  await app.register(cookie);
  app.decorateRequest('userId', null);

  // Sur chaque requête : si un cookie de session valide est présent,
  // on note l'utilisateur dans request.userId (sinon il reste à null).
  app.addHook('onRequest', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (!token) return;

    const session = await validateSession(token);
    if (!session) {
      reply.clearCookie(SESSION_COOKIE, { path: '/' }); // cookie expiré ou inconnu
      return;
    }

    request.userId = session.userId;
    if (session.renewed) {
      reply.setCookie(SESSION_COOKIE, token, sessionCookieOptions(session.expiresAt));
    }
  });

  // ─── Routes publiques ────────────────────────────────────────────────────

  app.get('/api/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { prefix: '/api' });

  // ─── Routes protégées ────────────────────────────────────────────────────
  // Tout ce qui est enregistré ici exige une session : une route ajoutée plus
  // tard est protégée par défaut, même si on oublie d'y penser.
  await app.register(
    async (api) => {
      api.addHook('onRequest', async (request) => {
        if (request.userId === null) throw unauthorized();
      });

      await api.register(companiesRoutes);
      await api.register(applicationsRoutes);
      await api.register(notesRoutes);
    },
    { prefix: '/api' },
  );

  return app;
}
