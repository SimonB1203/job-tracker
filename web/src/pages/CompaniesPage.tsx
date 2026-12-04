import { useState } from 'react';
import { CompanyFormDialog } from '../components/CompanyFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TableSkeleton } from '../components/Skeletons';
import { Button, FormError } from '../components/ui';
import { useApplications } from '../lib/applications';
import { useCompanies, useDeleteCompany } from '../lib/companies';
import type { Company } from '../lib/types';

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

// Fenêtre ouverte : ajout, modification ou confirmation de suppression
type DialogState =
  | { type: 'create' }
  | { type: 'edit'; company: Company }
  | { type: 'delete'; company: Company }
  | null;

export function CompaniesPage() {
  const { data: companies, isPending, error } = useCompanies();
  const { data: applications } = useApplications();
  const deleteCompany = useDeleteCompany();
  const [dialog, setDialog] = useState<DialogState>(null);

  if (isPending) return <TableSkeleton />;
  if (error) return <FormError message={error.message} />;

  // Nombre de candidatures par entreprise, calculé à partir de la liste déjà en cache
  const countFor = (companyId: number) =>
    applications?.filter((a) => a.companyId === companyId).length ?? 0;

  const closeDialog = () => setDialog(null);
  const toDelete = dialog?.type === 'delete' ? dialog.company : undefined;
  const deleteCount = toDelete ? countFor(toDelete.id) : 0;

  return (
    <div>
      <title>Entreprises · Job Tracker</title>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Entreprises</h1>
          <p className="text-sm text-slate-500">
            Les entreprises sont aussi créées automatiquement quand tu ajoutes une candidature.
          </p>
        </div>
        <Button onClick={() => setDialog({ type: 'create' })}>+ Nouvelle entreprise</Button>
      </div>

      {companies.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          Aucune entreprise pour l'instant.
        </p>
      ) : (
        <>
          {/* Petit écran : une carte par entreprise */}
          <ul className="space-y-3 md:hidden">
            {companies.map((company) => (
              <li key={company.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{company.name}</p>
                    {company.location && (
                      <p className="text-sm text-slate-600">{company.location}</p>
                    )}
                    <Website url={company.website} />
                  </div>
                  <CountBadge count={countFor(company.id)} />
                </div>
                <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setDialog({ type: 'edit', company })}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="danger"
                    className="flex-1"
                    onClick={() => setDialog({ type: 'delete', company })}
                  >
                    Supprimer
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {/* Grand écran : tableau */}
          <div className="hidden overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Nom</th>
                  <th className="px-4 py-3 font-medium">Lieu</th>
                  <th className="px-4 py-3 font-medium">Site web</th>
                  <th className="px-4 py-3 font-medium">Candidatures</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((company) => (
                  <tr key={company.id}>
                    <td className="px-4 py-3 font-medium">{company.name}</td>
                    <td className="px-4 py-3 text-slate-600">{company.location ?? '—'}</td>
                    <td className="px-4 py-3">
                      {company.website ? <Website url={company.website} /> : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <CountBadge count={countFor(company.id)} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-3 text-sm">
                        <button
                          type="button"
                          onClick={() => setDialog({ type: 'edit', company })}
                          className="text-slate-600 hover:text-slate-900"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => setDialog({ type: 'delete', company })}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <CompanyFormDialog
        open={dialog?.type === 'create' || dialog?.type === 'edit'}
        company={dialog?.type === 'edit' ? dialog.company : undefined}
        onClose={closeDialog}
      />

      {/* Confirmation avec le nombre de candidatures supprimées (voir docs/data-model.md) */}
      <ConfirmDialog
        open={toDelete !== undefined}
        title={`Supprimer ${toDelete?.name ?? ''} ?`}
        message={
          deleteCount > 0
            ? `${plural(deleteCount, 'candidature')} et leurs notes seront aussi supprimées. Cette action est définitive.`
            : "Cette entreprise n'a aucune candidature. Cette action est définitive."
        }
        pending={deleteCompany.isPending}
        onCancel={closeDialog}
        onConfirm={() => toDelete && deleteCompany.mutate(toDelete.id, { onSuccess: closeDialog })}
      />
    </div>
  );
}

// Lien vers le site, affiché sous forme courte ("swisscom.ch")
function Website({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-sm text-blue-700 underline">
      {new URL(url).hostname.replace(/^www\./, '')}
    </a>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        count > 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {plural(count, 'candidature')}
    </span>
  );
}
