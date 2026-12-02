// ⚠️ TEMPORAIRE — Phase 2 : sera remplacé par l'utilisateur de la session.
// En attendant, toutes les requêtes agissent au nom de l'utilisateur de
// développement créé par `npm run db:seed` (le premier utilisateur, id 1).
export function getCurrentUserId(): number {
  return 1;
}
