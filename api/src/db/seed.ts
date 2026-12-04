// Crée (ou réinitialise) un compte de développement pour se connecter rapidement.
// Lancer avec : npm run db:seed
import { db } from './index.js';
import { users } from './schema.js';
import { hashPassword } from '../lib/auth.js';

const DEV_EMAIL = 'dev@example.com';
const DEV_PASSWORD = 'devpassword';

const passwordHash = await hashPassword(DEV_PASSWORD);

await db
  .insert(users)
  .values({ email: DEV_EMAIL, passwordHash, name: 'Dev' })
  .onConflictDoUpdate({ target: users.email, set: { passwordHash } });

console.log(`Compte de développement : ${DEV_EMAIL} / ${DEV_PASSWORD}`);

await db.$client.end();
