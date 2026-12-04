import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ApplicationFields } from './ApplicationFields';
import { Button, FormError, TextField } from './ui';
import { ApiError } from '../lib/api';
import { emptyApplicationForm, useCompanies, useCreateApplication } from '../lib/applications';

// Fenêtre modale d'ajout, basée sur l'élément <dialog> natif du navigateur :
// fermeture avec Échap, focus piégé dans la fenêtre, fond assombri.
export function NewApplicationDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-full max-w-lg rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-900/40"
    >
      {/* Le formulaire n'existe que quand la fenêtre est ouverte : il repart vide à chaque fois */}
      {open && <NewApplicationForm onDone={onClose} />}
    </dialog>
  );
}

function NewApplicationForm({ onDone }: { onDone: () => void }) {
  const { data: companies } = useCompanies();
  const create = useCreateApplication();
  const [companyName, setCompanyName] = useState('');
  const [values, setValues] = useState(emptyApplicationForm);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    create.mutate({ companyName, values }, { onSuccess: onDone });
  }

  const error = create.error instanceof ApiError ? create.error : undefined;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-6">
      <h2 className="text-lg font-bold">Nouvelle candidature</h2>
      <FormError message={error?.code === 'VALIDATION_ERROR' ? undefined : create.error?.message} />

      <TextField
        label="Entreprise"
        required
        list="companies-list"
        placeholder="Choisir ou saisir une nouvelle entreprise"
        autoFocus
        value={companyName}
        onChange={(e) => setCompanyName(e.target.value)}
      />
      {/* Suggestions des entreprises existantes ; un nom inconnu crée une nouvelle entreprise */}
      <datalist id="companies-list">
        {companies?.map((company) => <option key={company.id} value={company.name} />)}
      </datalist>

      <ApplicationFields values={values} onChange={setValues} error={error} />

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Annuler
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? 'Ajout…' : 'Ajouter'}
        </Button>
      </div>
    </form>
  );
}
