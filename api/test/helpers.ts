import { sql } from 'drizzle-orm';
import type { FastifyInstance, InjectOptions } from 'fastify';
import { db } from '../src/db/index.js';
import { applications, companies, users } from '../src/db/schema.js';

export const TEST_PASSWORD = 'motdepasse-solide';

// Vide toutes les tables avant chaque test (appelé par test/setup.ts)
export async function resetDatabase() {
  // Garde-fou : ne jamais vider une base qui n'est pas une base de test
  if (!process.env.DATABASE_URL?.includes('test')) {
    throw new Error(`Refus de vider une base qui n'est pas une base de test : ${process.env.DATABASE_URL}`);
  }

  await db.execute(
    sql`TRUNCATE TABLE sessions, notes, applications, companies, users RESTART IDENTITY CASCADE`,
  );
}

// Crée un compte via l'API et renvoie le cookie de session à réutiliser
export async function signUp(app: FastifyInstance, email = 'dev@example.com') {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { email, password: TEST_PASSWORD, name: 'Dev' },
  });

  const session = res.cookies.find((c) => c.name === 'session');
  if (res.statusCode !== 201 || !session) {
    throw new Error(`Inscription impossible dans le test : ${res.statusCode} ${res.body}`);
  }

  return { userId: res.json().id as number, cookie: `session=${session.value}` };
}

// Renvoie une fonction qui fait app.inject() en ajoutant le cookie de session
export function withSession(app: FastifyInstance, cookie: string) {
  return (options: InjectOptions) =>
    app.inject({ ...options, headers: { ...options.headers, cookie } });
}

export type Requester = ReturnType<typeof withSession>;

// Crée un deuxième utilisateur avec une entreprise et une candidature, directement
// en base, pour vérifier qu'on ne peut jamais accéder aux données d'un autre.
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
