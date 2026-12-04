import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { buildApp } from '../src/app.js';
import { db } from '../src/db/index.js';
import { users } from '../src/db/schema.js';
import { TEST_PASSWORD, signUp, withSession } from './helpers.js';

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ logger: false });
});

afterAll(async () => {
  await app.close();
});

const register = (payload: object) =>
  app.inject({ method: 'POST', url: '/api/auth/register', payload });

const login = (email: string, password: string) =>
  app.inject({ method: 'POST', url: '/api/auth/login', payload: { email, password } });

describe('POST /api/auth/register', () => {
  it('crée le compte, ouvre une session et ne renvoie jamais le mot de passe', async () => {
    const res = await register({ email: '  Simon@Example.CH ', password: TEST_PASSWORD });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ id: expect.any(Number), email: 'simon@example.ch' });
    expect(res.json()).not.toHaveProperty('passwordHash');

    const cookie = res.cookies.find((c) => c.name === 'session');
    expect(cookie).toBeDefined();
    expect(cookie?.httpOnly).toBe(true);
  });

  it('stocke le mot de passe hashé avec argon2id', async () => {
    await register({ email: 'simon@example.ch', password: TEST_PASSWORD });

    const [user] = await db.select().from(users).where(eq(users.email, 'simon@example.ch'));

    expect(user.passwordHash).not.toBe(TEST_PASSWORD);
    expect(user.passwordHash.startsWith('$argon2id$')).toBe(true);
  });

  it('refuse un e-mail déjà utilisé, sans tenir compte des majuscules', async () => {
    await register({ email: 'simon@example.ch', password: TEST_PASSWORD });

    const res = await register({ email: 'SIMON@example.ch', password: TEST_PASSWORD });

    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('EMAIL_TAKEN');
  });

  it('refuse un mot de passe trop court et un e-mail invalide', async () => {
    const shortPassword = await register({ email: 'simon@example.ch', password: '1234' });
    const badEmail = await register({ email: 'pas-un-email', password: TEST_PASSWORD });

    expect(shortPassword.statusCode).toBe(400);
    expect(badEmail.statusCode).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('connecte avec les bons identifiants', async () => {
    await signUp(app, 'simon@example.ch');

    const res = await login('simon@example.ch', TEST_PASSWORD);

    expect(res.statusCode).toBe(200);
    expect(res.json().email).toBe('simon@example.ch');
    expect(res.cookies.find((c) => c.name === 'session')).toBeDefined();
  });

  it('renvoie la même erreur pour un mauvais mot de passe et un e-mail inconnu', async () => {
    await signUp(app, 'simon@example.ch');

    const wrongPassword = await login('simon@example.ch', 'mauvais-mot-de-passe');
    const unknownEmail = await login('inconnu@example.ch', TEST_PASSWORD);

    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.statusCode).toBe(401);
    // Même message : on ne révèle pas si l'e-mail a un compte
    expect(wrongPassword.json().error).toEqual(unknownEmail.json().error);
    expect(wrongPassword.cookies.find((c) => c.name === 'session')).toBeUndefined();
  });
});

describe('GET /api/auth/me', () => {
  it("renvoie l'utilisateur connecté", async () => {
    const { cookie } = await signUp(app, 'simon@example.ch');

    const res = await withSession(app, cookie)({ url: '/api/auth/me' });

    expect(res.statusCode).toBe(200);
    expect(res.json().email).toBe('simon@example.ch');
  });

  it('renvoie 401 sans session', async () => {
    const res = await app.inject({ url: '/api/auth/me' });

    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('UNAUTHORIZED');
  });

  it('renvoie 401 avec un jeton inventé', async () => {
    const res = await withSession(app, 'session=jeton-invente')({ url: '/api/auth/me' });
    expect(res.statusCode).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('ferme la session : le cookie ne fonctionne plus ensuite', async () => {
    const { cookie } = await signUp(app, 'simon@example.ch');
    const request = withSession(app, cookie);

    const res = await request({ method: 'POST', url: '/api/auth/logout' });
    expect(res.statusCode).toBe(204);

    const me = await request({ url: '/api/auth/me' });
    expect(me.statusCode).toBe(401);
  });
});

describe('routes protégées', () => {
  it.each([
    ['GET', '/api/companies'],
    ['POST', '/api/companies'],
    ['GET', '/api/applications'],
    ['PATCH', '/api/applications/1/move'],
    ['DELETE', '/api/notes/1'],
  ] as const)('%s %s renvoie 401 sans session', async (method, url) => {
    const res = await app.inject({ method, url, payload: {} });

    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('UNAUTHORIZED');
  });

  it('la route de santé reste publique', async () => {
    const res = await app.inject({ url: '/api/health' });
    expect(res.statusCode).toBe(200);
  });
});
