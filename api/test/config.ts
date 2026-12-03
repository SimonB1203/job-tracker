// Base de données dédiée aux tests : elle est vidée avant chaque test.
// Par défaut, sur le même serveur PostgreSQL que la base de dev (Codespace / Docker).
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://tracker:tracker@localhost:5432/tracker_test';
