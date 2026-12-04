import type { FastifyPluginAsync } from 'fastify';
import { and, asc, eq, ilike } from 'drizzle-orm';
import { db } from '../db/index.js';
import { companies } from '../db/schema.js';
import { getCurrentUserId } from '../lib/current-user.js';
import { badRequest, notFound } from '../lib/errors.js';
import {
  createCompanyBody,
  idParams,
  listCompaniesQuery,
  updateCompanyBody,
} from '../schemas/company.js';

// Chaque route suit le même schéma :
// 1. valider l'entrée (Zod lance une erreur → 400 automatiquement)
// 2. filtrer sur l'utilisateur courant (on ne touche jamais aux données d'un autre)
// 3. faire la requête et renvoyer du JSON
export const companiesRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/companies?search=goo
  app.get('/companies', async (request) => {
    const userId = getCurrentUserId(request);
    const { search } = listCompaniesQuery.parse(request.query);

    return db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.userId, userId),
          search ? ilike(companies.name, `%${search}%`) : undefined,
        ),
      )
      .orderBy(asc(companies.name));
  });

  // POST /api/companies
  app.post('/companies', async (request, reply) => {
    const userId = getCurrentUserId(request);
    const data = createCompanyBody.parse(request.body);

    const [company] = await db
      .insert(companies)
      .values({ ...data, userId })
      .returning();

    return reply.status(201).send(company);
  });

  // GET /api/companies/:id
  app.get('/companies/:id', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);

    const [company] = await db
      .select()
      .from(companies)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)));

    // 404 aussi si l'entreprise appartient à un autre utilisateur (voir docs/api.md)
    if (!company) throw notFound('Entreprise');
    return company;
  });

  // PATCH /api/companies/:id
  app.patch('/companies/:id', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    const data = updateCompanyBody.parse(request.body);

    if (Object.keys(data).length === 0) throw badRequest('Aucun champ à modifier');

    const [company] = await db
      .update(companies)
      .set(data)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();

    if (!company) throw notFound('Entreprise');
    return company;
  });

  // DELETE /api/companies/:id — supprime aussi ses candidatures (cascade en base)
  app.delete('/companies/:id', async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);

    const [deleted] = await db
      .delete(companies)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning({ id: companies.id });

    if (!deleted) throw notFound('Entreprise');
    return reply.status(204).send();
  });
};
