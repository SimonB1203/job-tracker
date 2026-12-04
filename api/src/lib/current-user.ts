import type { FastifyRequest } from 'fastify';
import { unauthorized } from './errors.js';

// Ajoute request.userId au type de Fastify. Il est rempli par le hook
// d'authentification de src/app.ts à partir du cookie de session.
declare module 'fastify' {
  interface FastifyRequest {
    userId: number | null;
  }
}

export function getCurrentUserId(request: FastifyRequest): number {
  if (request.userId === null) throw unauthorized();
  return request.userId;
}
