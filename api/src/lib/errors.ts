// Erreur "métier" : on la lance dans une route, le gestionnaire d'erreurs
// (src/app.ts) la transforme en réponse JSON au format de docs/api.md.
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (resource: string) =>
  new AppError(404, 'NOT_FOUND', `${resource} introuvable`);

export const badRequest = (message: string) =>
  new AppError(400, 'VALIDATION_ERROR', message);

export const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Non connecté');
