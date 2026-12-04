import type { FastifyPluginAsync } from 'fastify';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { applications, notes } from '../db/schema.js';
import { getCurrentUserId } from '../lib/current-user.js';
import { notFound } from '../lib/errors.js';
import { getOwnedApplication } from '../lib/ownership.js';
import { idParams } from '../schemas/company.js';
import { noteBody } from '../schemas/note.js';

// Une note n'a pas de user_id : on vérifie la propriété via sa candidature
async function assertNoteOwned(noteId: number, userId: number) {
  const [row] = await db
    .select({ id: notes.id })
    .from(notes)
    .innerJoin(applications, eq(notes.applicationId, applications.id))
    .where(and(eq(notes.id, noteId), eq(applications.userId, userId)));

  if (!row) throw notFound('Note');
}

export const notesRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/applications/:id/notes — plus récentes en premier
  app.get('/applications/:id/notes', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    await getOwnedApplication(id, userId);

    return db
      .select()
      .from(notes)
      .where(eq(notes.applicationId, id))
      .orderBy(desc(notes.createdAt));
  });

  // POST /api/applications/:id/notes
  app.post('/applications/:id/notes', async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    const { content } = noteBody.parse(request.body);
    await getOwnedApplication(id, userId);

    const [note] = await db.insert(notes).values({ applicationId: id, content }).returning();
    return reply.status(201).send(note);
  });

  // PATCH /api/notes/:id
  app.patch('/notes/:id', async (request) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    const { content } = noteBody.parse(request.body);
    await assertNoteOwned(id, userId);

    const [note] = await db.update(notes).set({ content }).where(eq(notes.id, id)).returning();
    return note;
  });

  // DELETE /api/notes/:id
  app.delete('/notes/:id', async (request, reply) => {
    const userId = getCurrentUserId(request);
    const { id } = idParams.parse(request.params);
    await assertNoteOwned(id, userId);

    await db.delete(notes).where(eq(notes.id, id));
    return reply.status(204).send();
  });
};
