// Crée l'utilisateur de développement utilisé tant que l'authentification
// n'existe pas (voir src/lib/current-user.ts). Lancer avec : npm run db:seed
import { eq } from 'drizzle-orm';
import { db } from './index.js';
import { users } from './schema.js';

const DEV_EMAIL = 'dev@example.com';

await db
  .insert(users)
  .values({ email: DEV_EMAIL, passwordHash: 'not-a-real-hash', name: 'Dev' })
  .onConflictDoNothing({ target: users.email });

const [devUser] = await db.select().from(users).where(eq(users.email, DEV_EMAIL));
console.log(`Utilisateur de développement : id=${devUser.id} (${devUser.email})`);

await db.$client.end();
