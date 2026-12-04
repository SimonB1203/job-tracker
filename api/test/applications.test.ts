import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { type Requester, createOtherUserData, signUp, withSession } from './helpers.js';

let app: FastifyInstance;
let request: Requester;
let companyId: number;

beforeAll(async () => {
  app = await buildApp({ logger: false });
});

afterAll(async () => {
  await app.close();
});

// La base est vidée avant chaque test (test/setup.ts) : on recrée une entreprise à chaque fois
beforeEach(async () => {
  // Chaque test commence connecté avec un compte tout neuf
  const session = await signUp(app);
  request = withSession(app, session.cookie);
  const res = await request({
    method: 'POST',
    url: '/api/companies',
    payload: { name: 'Swisscom' },
  });
  companyId = res.json().id;
});

const createApplication = async (payload: Record<string, unknown>) => {
  const res = await request({
    method: 'POST',
    url: '/api/applications',
    payload: { companyId, ...payload },
  });
  return res.json();
};

const move = (id: number, status: string, sortOrder: number) =>
  request({
    method: 'PATCH',
    url: `/api/applications/${id}/move`,
    payload: { status, sortOrder },
  });

const listColumn = async (status: string) => {
  const res = await request({ url: `/api/applications?status=${status}` });
  return res.json() as { id: number; sortOrder: number }[];
};

describe('POST /api/applications', () => {
  it('crée une candidature, par défaut dans la colonne "wishlist"', async () => {
    const res = await request({
      method: 'POST',
      url: '/api/applications',
      payload: { companyId, position: 'Développeur Fullstack', appliedAt: '2026-12-02' },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      position: 'Développeur Fullstack',
      status: 'wishlist',
      appliedAt: '2026-12-02',
      sortOrder: 0,
    });
  });

  it('place la nouvelle candidature en bas de sa colonne', async () => {
    const a = await createApplication({ position: 'A' });
    const b = await createApplication({ position: 'B' });
    const c = await createApplication({ position: 'C', status: 'applied' });

    expect(a.sortOrder).toBe(0);
    expect(b.sortOrder).toBe(1);
    expect(c.sortOrder).toBe(0); // première de la colonne "applied"
  });

  it("refuse l'entreprise d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const res = await request({
      method: 'POST',
      url: '/api/applications',
      payload: { companyId: other.companyId, position: 'Test' },
    });

    expect(res.statusCode).toBe(404);
    expect(res.json().error.message).toBe('Entreprise introuvable');
  });

  it('refuse un statut inconnu et une date mal formée', async () => {
    const badStatus = await request({
      method: 'POST',
      url: '/api/applications',
      payload: { companyId, position: 'Test', status: 'hired' },
    });
    const badDate = await request({
      method: 'POST',
      url: '/api/applications',
      payload: { companyId, position: 'Test', appliedAt: '02.12.2026' },
    });

    expect(badStatus.statusCode).toBe(400);
    expect(badDate.statusCode).toBe(400);
  });
});

describe('GET /api/applications', () => {
  it("trie par colonne du kanban puis par position, avec le nom de l'entreprise", async () => {
    await createOtherUserData();
    const applied = await createApplication({ position: 'Envoyée', status: 'applied' });
    const wishlist = await createApplication({ position: 'À postuler' });

    const res = await request({ url: '/api/applications' });
    const body = res.json();

    expect(res.statusCode).toBe(200);
    // La candidature de l'autre utilisateur n'apparaît pas
    expect(body.map((a: { id: number }) => a.id)).toEqual([wishlist.id, applied.id]);
    expect(body[0].company).toEqual({ id: companyId, name: 'Swisscom' });
  });

  it('filtre par statut avec ?status=', async () => {
    await createApplication({ position: 'A' });
    const applied = await createApplication({ position: 'B', status: 'applied' });

    const column = await listColumn('applied');

    expect(column.map((a) => a.id)).toEqual([applied.id]);
  });
});

describe('GET /api/applications/:id', () => {
  it("renvoie la candidature avec son entreprise et ses notes", async () => {
    const application = await createApplication({ position: 'Développeur' });
    await request({
      method: 'POST',
      url: `/api/applications/${application.id}/notes`,
      payload: { content: 'Entretien RH lundi' },
    });

    const res = await request({ url: `/api/applications/${application.id}` });

    expect(res.statusCode).toBe(200);
    expect(res.json().company.name).toBe('Swisscom');
    expect(res.json().notes).toHaveLength(1);
    expect(res.json().notes[0].content).toBe('Entretien RH lundi');
  });

  it("renvoie 404 pour la candidature d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const res = await request({ url: `/api/applications/${other.applicationId}` });

    expect(res.statusCode).toBe(404);
  });
});

describe('PATCH /api/applications/:id', () => {
  it('peut vider un champ facultatif avec null', async () => {
    const application = await createApplication({ position: 'Dev', followUpAt: '2026-12-15' });

    const res = await request({
      method: 'PATCH',
      url: `/api/applications/${application.id}`,
      payload: { followUpAt: null },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().followUpAt).toBeNull();
  });

  it('place la carte en bas de sa nouvelle colonne quand le statut change', async () => {
    await createApplication({ position: 'A', status: 'applied' }); // position 0
    await createApplication({ position: 'B', status: 'applied' }); // position 1
    const c = await createApplication({ position: 'C' }); // wishlist

    const res = await request({
      method: 'PATCH',
      url: `/api/applications/${c.id}`,
      payload: { status: 'applied' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().sortOrder).toBe(2);
    const column = await listColumn('applied');
    expect(column.at(-1)?.id).toBe(c.id);
  });

  it("refuse de rattacher la candidature à l'entreprise d'un autre utilisateur", async () => {
    const other = await createOtherUserData();
    const application = await createApplication({ position: 'Dev' });

    const res = await request({
      method: 'PATCH',
      url: `/api/applications/${application.id}`,
      payload: { companyId: other.companyId },
    });

    expect(res.statusCode).toBe(404);
  });
});

describe('PATCH /api/applications/:id/move', () => {
  it('réordonne les cartes dans une même colonne', async () => {
    const a = await createApplication({ position: 'A', status: 'applied' }); // position 0
    const b = await createApplication({ position: 'B', status: 'applied' }); // position 1

    const res = await move(b.id, 'applied', 0);

    expect(res.statusCode).toBe(200);
    const column = await listColumn('applied');
    expect(column.map((x) => x.id)).toEqual([b.id, a.id]);
  });

  it("insère la carte dans une autre colonne et décale les suivantes", async () => {
    const a = await createApplication({ position: 'A', status: 'applied' }); // position 0
    const b = await createApplication({ position: 'B', status: 'applied' }); // position 1
    const c = await createApplication({ position: 'C' }); // wishlist

    await move(c.id, 'applied', 1);

    const column = await listColumn('applied');
    expect(column.map((x) => x.id)).toEqual([a.id, c.id, b.id]);
    expect(column.map((x) => x.sortOrder)).toEqual([0, 1, 2]);
    expect(await listColumn('wishlist')).toHaveLength(0);
  });

  it("renvoie 404 pour la candidature d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const res = await move(other.applicationId, 'offer', 0);

    expect(res.statusCode).toBe(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  it('supprime la candidature', async () => {
    const application = await createApplication({ position: 'Dev' });

    const res = await request({ method: 'DELETE', url: `/api/applications/${application.id}` });

    expect(res.statusCode).toBe(204);
    const after = await request({ url: `/api/applications/${application.id}` });
    expect(after.statusCode).toBe(404);
  });
});
