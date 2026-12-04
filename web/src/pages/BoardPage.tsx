import { useQuery } from '@tanstack/react-query';
import { FormError, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { STATUSES } from '../lib/types';
import type { ApplicationListItem } from '../lib/types';

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('fr-CH');

// Première version du tableau : affichage des candidatures par colonne.
// L'ajout et le glisser-déposer arrivent à l'étape suivante.
export function BoardPage() {
  const { data: applications, isPending, error } = useQuery({
    queryKey: ['applications'],
    queryFn: () => api<ApplicationListItem[]>('/applications'),
  });

  if (isPending) return <Spinner />;
  if (error) return <FormError message={error.message} />;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Mes candidatures</h1>

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {STATUSES.map((status) => {
          // L'API renvoie déjà les candidatures triées par colonne puis par position
          const cards = applications.filter((a) => a.status === status.value);

          return (
            <section key={status.value} className="rounded-xl bg-slate-100 p-3">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                {status.label}
                <span className="ml-auto text-slate-400">{cards.length}</span>
              </h2>

              <ul className="space-y-2">
                {cards.map((application) => (
                  <li
                    key={application.id}
                    className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200"
                  >
                    <p className="font-medium">{application.position}</p>
                    <p className="text-sm text-slate-600">{application.company.name}</p>
                    {application.appliedAt && (
                      <p className="mt-2 text-xs text-slate-400">
                        Envoyée le {formatDate(application.appliedAt)}
                      </p>
                    )}
                  </li>
                ))}
                {cards.length === 0 && (
                  <li className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-400">
                    Aucune candidature
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
