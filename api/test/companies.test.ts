import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { type Requester, createOtherUserData, signUp, withSession } from './helpers.js';

let app: FastifyInstance;
let request: Requester;
let userId: number;

beforeAll(async () => {
  app = await buildApp({ logger: false });
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  // Chaque test commence connecté avec un compte tout neuf
  const session = await signUp(app);
  userId = session.userId;
  request = withSession(app, session.cookie);
});

const createCompany = (payload: object) =>
  request({ method: 'POST', url: '/api/companies', payload });

describe('POST /api/companies', () => {
  it('crée une entreprise', async () => {
    const res = await createCompany({ name: 'Swisscom', location: 'Berne' });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      id: expect.any(Number),
      userId,
      name: 'Swisscom',
      location: 'Berne',
      website: null,
    });
  });

  it('refuse une entreprise sans nom', async () => {
    const res = await createCompany({});

    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
    expect(res.json().error.details).toContainEqual(expect.objectContaining({ field: 'name' }));
  });

  it('refuse un site web qui n’est pas une URL', async () => {
    const res = await createCompany({ name: 'Swisscom', website: 'pas une url' });
    expect(res.statusCode).toBe(400);
  });
});

describe('GET /api/companies', () => {
  it("ne renvoie que les entreprises de l'utilisateur, triées par nom", async () => {
    await createOtherUserData();
    await createCompany({ name: 'Swisscom' });
    await createCompany({ name: 'Logitech' });

    const res = await request({ url: '/api/companies' });

    expect(res.statusCode).toBe(200);
    expect(res.json().map((c: { name: string }) => c.name)).toEqual(['Logitech', 'Swisscom']);
  });

  it('filtre par nom avec ?search=, sans tenir compte des majuscules', async () => {
    await createCompany({ name: 'Swisscom' });
    await createCompany({ name: 'Logitech' });

    const res = await request({ url: '/api/companies?search=SWISS' });

    expect(res.json().map((c: { name: string }) => c.name)).toEqual(['Swisscom']);
  });
});

describe('GET /api/companies/:id', () => {
  it('renvoie le détail', async () => {
    const { id } = (await createCompany({ name: 'Swisscom' })).json();

    const res = await request({ url: `/api/companies/${id}` });

    expect(res.statusCode).toBe(200);
    expect(res.json().name).toBe('Swisscom');
  });

  it("renvoie 404 pour l'entreprise d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const res = await request({ url: `/api/companies/${other.companyId}` });

    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });
});

describe('PATCH /api/companies/:id', () => {
  it('modifie seulement les champs envoyés', async () => {
    const { id } = (await createCompany({ name: 'Swisscom', location: 'Berne' })).json();

    const res = await request({
      method: 'PATCH',
      url: `/api/companies/${id}`,
      payload: { location: 'Zurich' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ name: 'Swisscom', location: 'Zurich' });
  });

  it('peut vider le site web et le lieu avec null', async () => {
    const { id } = (
      await createCompany({ name: 'Swisscom', website: 'https://swisscom.ch', location: 'Berne' })
    ).json();

    const res = await request({
      method: 'PATCH',
      url: `/api/companies/${id}`,
      payload: { website: null, location: null },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ website: null, location: null });
  });

  it('refuse une modification vide', async () => {
    const { id } = (await createCompany({ name: 'Swisscom' })).json();

    const res = await request({ method: 'PATCH', url: `/api/companies/${id}`, payload: {} });

    expect(res.statusCode).toBe(400);
  });

  it("ne peut pas modifier l'entreprise d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const res = await request({
      method: 'PATCH',
      url: `/api/companies/${other.companyId}`,
      payload: { name: 'Piraté' },
    });

    expect(res.statusCode).toBe(404);
  });
});

describe('DELETE /api/companies/:id', () => {
  it('supprime l’entreprise et ses candidatures (cascade)', async () => {
    const { id: companyId } = (await createCompany({ name: 'Swisscom' })).json();
    const { id: applicationId } = (
      await request({
        method: 'POST',
        url: '/api/applications',
        payload: { companyId, position: 'Développeur' },
      })
    ).json();

    const res = await request({ method: 'DELETE', url: `/api/companies/${companyId}` });

    expect(res.statusCode).toBe(204);
    const applicationRes = await request({ url: `/api/applications/${applicationId}` });
    expect(applicationRes.statusCode).toBe(404);
  });

  it("ne peut pas supprimer l'entreprise d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const res = await request({ method: 'DELETE', url: `/api/companies/${other.companyId}` });

    expect(res.statusCode).toBe(404);
  });
});
