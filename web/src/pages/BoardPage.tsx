import { useState } from 'react';
import { KanbanBoard } from '../components/KanbanBoard';
import { NewApplicationDialog } from '../components/NewApplicationDialog';
import { Button, FormError, Spinner } from '../components/ui';
import { useApplications } from '../lib/applications';

export function BoardPage() {
  const { data: applications, isPending, error } = useApplications();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (isPending) return <Spinner />;
  if (error) return <FormError message={error.message} />;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mes candidatures</h1>
          <p className="text-sm text-slate-500">
            Glisse les cartes d'une colonne à l'autre. Clique sur un poste pour voir le détail.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>+ Nouvelle candidature</Button>
      </div>

      <KanbanBoard applications={applications} />
      <NewApplicationDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
