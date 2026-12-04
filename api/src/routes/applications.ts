import type { FastifyPluginAsync } from 'fastify';
import { and, asc, desc, eq, gte, ne, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { applications, companies, notes } from '../db/schema.js';
import type { ApplicationStatus } from '../db/schema.js';
import { getCurrentUserId } from '../lib/current-user.js';
import { badRequest, notFound } from '../lib/errors.js';
import { assertCompanyOwned, getOwnedApplication } from '../lib/ownership.js';
import {
  createApplicationBody,
  listApplicationsQuery,
  moveApplicationBody,
  updateApplicationBody,
} from '../schemas/application.js';
import { idParams } from '../schemas/company.js';

// Position juste après la dernière carte d'une colonne (0 si la colonne est vide)
async function nextSortOrder(userId: number, status: ApplicationStatus) {
  const [{ nextOrder }] = await db
    .select({
      nextOrder: sql<number>`coalesce(max(${applications.sortOrder}), -1) + 1`.mapWith(Number),
    })
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.status, status)));

  return nextOrder;
}

export const applicationsRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/applications?status=applied
  // Chaque candidature est renvoyée avec { company: { id, name } } pour afficher les cartes du kanban
  app.get('/applications', async (request) => {
    const userId = getCurrentUserId(request);
    const { status } = listApplicationsQuery.parse(request.query);

    const rows = await db
      .select({
        application: applications,
        company: { id: companies.id, name: companies.name },
      })
      .from(applications)
      .innerJoin(companies, eq(applications.companyId, companies.id))
      .where(
        and(
          eq(applications.userId, userId),
          status ? eq(applications.status, status) : undefined,
        ),
      )
      // L'enum est trié dans l'ordre de sa déclaration = ordre des colonnes du kanban
      .orderBy(asc(applications.status), asc(applications.sortOrder));

    return rows.map(({ application, company }) => ({ ...application, company }));
  });

  // POST /api/applications — la nouvelle carte va en bas de sa colonne
  app.post('/applications', async (request, reply) => {
    const userId = getCurrentUserId(request);
    const data = createApplicationBody.parse(request.body);

    // Empêche de rattacher une candidature à l'entreprise d'un autre utilisateur
    await assertCompanyOwned(data.companyId, userId);

    const status = data.status ?? 'wishlist';
    const sortOrder = await nextSortOrder(userId, status);

    const [application] = await db
      .insert(applications)
      .values({ ...data, status, userId, sortOrder })
      .returning();

    return reply.status(201).send(application);
  });

  // GET /api/applications/:id — avec l'entreprise et les notes
  app.get('/applications/:id', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);

    const [row] = await db
      .select({ application: applications, company: companies })
      .from(applications)
      .innerJoin(companies, eq(applications.companyId, companies.id))
      .where(and(eq(applications.id, id), eq(applications.userId, userId)));

    if (!row) throw notFound('Candidature');

    const applicationNotes = await db
      .select()
      .from(notes)
      .where(eq(notes.applicationId, id))
      .orderBy(desc(notes.createdAt));

    return { ...row.application, company: row.company, notes: applicationNotes };
  });

  // PATCH /api/applications/:id — pour choisir la position dans le kanban, utiliser /move.
  // Si le statut change ici (ex. depuis la page de détail), la carte va en bas de sa nouvelle colonne.
  app.patch('/applications/:id', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    const data = updateApplicationBody.parse(request.body);

    if (Object.keys(data).length === 0) throw badRequest('Aucun champ à modifier');

    const current = await getOwnedApplication(id, userId);
    if (data.companyId !== undefined) await assertCompanyOwned(data.companyId, userId);

    const changes: Partial<typeof applications.$inferInsert> = { ...data };
    if (data.status && data.status !== current.status) {
      changes.sortOrder = await nextSortOrder(userId, data.status);
    }

    const [application] = await db
      .update(applications)
      .set(changes)
      .where(eq(applications.id, id))
      .returning();

    return application;
  });

  // DELETE /api/applications/:id — supprime aussi ses notes (cascade en base)
  app.delete('/applications/:id', async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);

    const [deleted] = await db
      .delete(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .returning({ id: applications.id });

    if (!deleted) throw notFound('Candidature');
    return reply.status(204).send();
  });

  // PATCH /api/applications/:id/move — glisser-déposer dans le kanban
  // Les cartes de la colonne cible situées à cette position ou après sont
  // décalées d'un cran pour faire de la place. Tout se fait dans une transaction :
  // soit tout réussit, soit rien n'est modifié.
  app.patch('/applications/:id/move', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    const { status, sortOrder } = moveApplicationBody.parse(request.body);

    await getOwnedApplication(id, userId);

    return db.transaction(async (tx) => {
      await tx
        .update(applications)
        .set({ sortOrder: sql`${applications.sortOrder} + 1` })
        .where(
          and(
            eq(applications.userId, userId),
            eq(applications.status, status),
            gte(applications.sortOrder, sortOrder),
            ne(applications.id, id),
          ),
        );

      const [moved] = await tx
        .update(applications)
        .set({ status, sortOrder })
        .where(eq(applications.id, id))
        .returning();

      return moved;
    });
  });
};
