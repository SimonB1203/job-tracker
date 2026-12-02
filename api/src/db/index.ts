import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

// Connexion unique partagée par toute l'API
export const db = drizzle({
  connection: process.env.DATABASE_URL!,
  schema,
});
