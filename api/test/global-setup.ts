import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { TEST_DATABASE_URL } from './config';

export async function setup() {
  const url = new URL(TEST_DATABASE_URL);
  const dbName = url.pathname.slice(1);

  // 1. Crée la base de test si elle n'existe pas (connexion à la base "postgres" par défaut)
  const adminUrl = new URL(TEST_DATABASE_URL);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
  }
  await admin.end();

  // 2. Applique les migrations du dossier drizzle/ : même schéma qu'en dev
  const db = drizzle({ connection: TEST_DATABASE_URL });
  await migrate(db, { migrationsFolder: './drizzle' });
  await db.$client.end();
}
