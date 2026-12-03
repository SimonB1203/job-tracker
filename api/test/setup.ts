import { afterAll, beforeEach } from 'vitest';
import { db } from '../src/db/index.js';
import { resetDatabase } from './helpers.js';

// Chaque test part d'une base vide : les tests ne dépendent pas les uns des autres
beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await db.$client.end();
});
