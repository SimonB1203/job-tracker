import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { applications, companies } from '../db/schema.js';
import { notFound } from './errors.js';

// Vérifications réutilisées par plusieurs routes : la ressource existe ET
// appartient à l'utilisateur courant. Sinon → 404 (voir docs/api.md).

export async function assertCompanyOwned(companyId: number, userId: number) {
  const [company] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(and(eq(companies.id, companyId), eq(companies.userId, userId)));

  if (!company) throw notFound('Entreprise');
}

export async function getOwnedApplication(applicationId: number, userId: number) {
  const [application] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)));

  if (!application) throw notFound('Candidature');
  return application;
}
