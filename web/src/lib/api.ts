// Petit client HTTP pour l'API. Toutes les requêtes passent par ici :
// - préfixe /api (redirigé vers Fastify par Vite en dev)
// - envoi et lecture du JSON
// - erreurs de l'API transformées en ApiError, avec le code et le message de docs/api.md

export interface FieldIssue {
  field: string;
  issue: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: FieldIssue[];

  constructor(status: number, code: string, message: string, details?: FieldIssue[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  // Message d'erreur d'un champ précis du formulaire, s'il y en a un
  fieldError(field: string) {
    return this.details?.find((d) => d.field === field)?.issue;
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const hasBody = options.body !== undefined;

  const res = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const error = data?.error;
    throw new ApiError(
      res.status,
      error?.code ?? 'UNKNOWN',
      error?.message ?? 'Une erreur inattendue est survenue',
      error?.details,
    );
  }

  return data as T;
}
