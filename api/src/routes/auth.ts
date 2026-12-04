import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import {
  SESSION_COOKIE,
  createSession,
  hashPassword,
  invalidateSession,
  sessionCookieOptions,
  verifyPassword,
} from '../lib/auth.js';
import { getCurrentUserId } from '../lib/current-user.js';
import { AppError, notFound } from '../lib/errors.js';
import { loginBody, registerBody } from '../schemas/auth.js';

// Colonnes renvoyées au client : jamais le hash du mot de passe
const publicUser = {
  id: users.id,
  email: users.email,
  name: users.name,
  createdAt: users.createdAt,
};

// Hash calculé une fois au démarrage, utilisé quand l'e-mail n'existe pas :
// la réponse prend alors autant de temps que pour un mauvais mot de passe,
// ce qui empêche de deviner quels e-mails ont un compte en mesurant le temps.
const DUMMY_HASH = await hashPassword('mot-de-passe-factice');

const invalidCredentials = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou mot de passe incorrect');

export const authRoutes: FastifyPluginAsync = async (app) => {
  // POST /api/auth/register
  app.post('/auth/register', async (request, reply) => {
    const { email, password, name } = registerBody.parse(request.body);

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'Cet e-mail est déjà utilisé');

    const [user] = await db
      .insert(users)
      .values({ email, name, passwordHash: await hashPassword(password) })
      .returning(publicUser);

    const { token, expiresAt } = await createSession(user.id);
    reply.setCookie(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));

    return reply.status(201).send(user);
  });

  // POST /api/auth/login
  app.post('/auth/login', async (request, reply) => {
    const { email, password } = loginBody.parse(request.body);

    const [user] = await db.select().from(users).where(eq(users.email, email));

    if (!user) {
      await verifyPassword(DUMMY_HASH, password);
      throw invalidCredentials();
    }
    if (!(await verifyPassword(user.passwordHash, password))) {
      throw invalidCredentials();
    }

    const { token, expiresAt } = await createSession(user.id);
    reply.setCookie(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));

    return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
  });

  // POST /api/auth/logout — supprime la session en base et le cookie
  app.post('/auth/logout', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) await invalidateSession(token);

    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return reply.status(204).send();
  });

  // GET /api/auth/me — l'utilisateur connecté
  app.get('/auth/me', async (request) => {
    const userId = getCurrentUserId(request);

    const [user] = await db.select(publicUser).from(users).where(eq(users.id, userId));
    if (!user) throw notFound('Utilisateur');
    return user;
  });
};
