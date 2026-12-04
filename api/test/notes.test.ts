import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { type Requester, createOtherUserData, signUp, withSession } from './helpers.js';

let app: FastifyInstance;
let request: Requester;
let applicationId: number;

beforeAll(async () => {
  app = await buildApp({ logger: false });
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  // Chaque test commence connecté avec un compte tout neuf
  const session = await signUp(app);
  request = withSession(app, session.cookie);
  const company = await request({
    method: 'POST',
    url: '/api/companies',
    payload: { name: 'Swisscom' },
  });
  const application = await request({
    method: 'POST',
    url: '/api/applications',
    payload: { companyId: company.json().id, position: 'Développeur' },
  });
  applicationId = application.json().id;
});

const addNote = (content: string, id = applicationId) =>
  request({ method: 'POST', url: `/api/applications/${id}/notes`, payload: { content } });

describe('notes', () => {
  it('ajoute et liste les notes d’une candidature', async () => {
    const created = await addNote('Entretien RH lundi');

    expect(created.statusCode).toBe(201);
    const list = await request({ url: `/api/applications/${applicationId}/notes` });
    expect(list.json()).toHaveLength(1);
    expect(list.json()[0]).toMatchObject({ applicationId, content: 'Entretien RH lundi' });
  });

  it('refuse une note vide', async () => {
    const res = await addNote('   ');
    expect(res.statusCode).toBe(400);
  });

  it('modifie puis supprime une note', async () => {
    const { id } = (await addNote('Brouillon')).json();

    const patched = await request({
      method: 'PATCH',
      url: `/api/notes/${id}`,
      payload: { content: 'Version finale' },
    });
    expect(patched.json().content).toBe('Version finale');

    const deleted = await request({ method: 'DELETE', url: `/api/notes/${id}` });
    expect(deleted.statusCode).toBe(204);
  });

  it("ne donne pas accès aux notes d'un autre utilisateur", async () => {
    const other = await createOtherUserData();

    const list = await request({ url: `/api/applications/${other.applicationId}/notes` });
    const add = await addNote('Intrusion', other.applicationId);

    expect(list.statusCode).toBe(404);
    expect(add.statusCode).toBe(404);
  });
});
