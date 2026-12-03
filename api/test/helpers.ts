import { sql } from 'drizzle-orm';
import { db } from '../src/db/index.js';
import { applications, companies, users } from '../src/db/schema.js';

// Vide toutes les tables et recrée l'utilisateur de développement (id 1),
// celui que renvoie getCurrentUserId() tant que l'authentification n'existe pas.
export async function resetDatabase() {
  // Garde-fou : ne jamais vider une base qui n'est pas une base de test
  if (!process.env.DATABASE_URL?.includes('test')) {
    throw new Error(`Refus de vider une base qui n'est pas une base de test : ${process.env.DATABASE_URL}`);
  }

  await db.execute(sql`TRUNCATE TABLE notes, applications, companies, users RESTART IDENTITY CASCADE`);
  await db.insert(users).values({ email: 'dev@example.com', passwordHash: 'x', name: 'Dev' });
}

// Crée un deuxième utilisateur avec une entreprise et une candidature,
// pour vérifier qu'on ne peut jamais accéder aux données d'un autre.
export async function createOtherUserData() {
  const [user] = await db
    .insert(users)
    .values({ email: 'other@example.com', passwordHash: 'x' })
    .returning();
  const [company] = await db
    .insert(companies)
    .values({ userId: user.id, name: 'Autre SA' })
    .returning();
  const [application] = await db
    .insert(applications)
    .values({ userId: user.id, companyId: company.id, position: 'Poste secret' })
    .returning();

  return { userId: user.id, companyId: company.id, applicationId: application.id };
}
