import { useState } from 'react';
import type { FormEvent } from 'react';
import { Modal } from './Modal';
import { Button, FormError, TextField } from './ui';
import { ApiError } from '../lib/api';
import {
  emptyCompanyForm,
  toCompanyFormValues,
  useCreateCompany,
  useUpdateCompany,
} from '../lib/companies';
import type { CompanyFormValues } from '../lib/companies';
import type { Company } from '../lib/types';

// Ajout (company absent) ou modification (company fourni) d'une entreprise
export function CompanyFormDialog({
  open,
  company,
  onClose,
}: {
  open: boolean;
  company?: Company;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose}>
      {company ? (
        <EditCompanyForm company={company} onDone={onClose} />
      ) : (
        <CreateCompanyForm onDone={onClose} />
      )}
    </Modal>
  );
}

function CreateCompanyForm({ onDone }: { onDone: () => void }) {
  const create = useCreateCompany();
  return (
    <CompanyForm
      title="Nouvelle entreprise"
      submitLabel="Ajouter"
      initialValues={emptyCompanyForm}
      mutation={create}
      onDone={onDone}
    />
  );
}

function EditCompanyForm({ company, onDone }: { company: Company; onDone: () => void }) {
  const update = useUpdateCompany(company.id);
  return (
    <CompanyForm
      title="Modifier l'entreprise"
      submitLabel="Enregistrer"
      initialValues={toCompanyFormValues(company)}
      mutation={update}
      onDone={onDone}
    />
  );
}

function CompanyForm({
  title,
  submitLabel,
  initialValues,
  mutation,
  onDone,
}: {
  title: string;
  submitLabel: string;
  initialValues: CompanyFormValues;
  mutation: ReturnType<typeof useCreateCompany>;
  onDone: () => void;
}) {
  const [values, setValues] = useState(initialValues);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate(values, { onSuccess: onDone });
  }

  const error = mutation.error instanceof ApiError ? mutation.error : undefined;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <FormError message={error?.code === 'VALIDATION_ERROR' ? undefined : mutation.error?.message} />

      <TextField
        label="Nom"
        required
        autoFocus
        value={values.name}
        onChange={(e) => setValues({ ...values, name: e.target.value })}
        error={error?.fieldError('name')}
      />
      <TextField
        label="Lieu"
        placeholder="ex. Lausanne"
        value={values.location}
        onChange={(e) => setValues({ ...values, location: e.target.value })}
        error={error?.fieldError('location')}
      />
      <TextField
        label="Site web"
        type="url"
        placeholder="https://"
        value={values.website}
        onChange={(e) => setValues({ ...values, website: e.target.value })}
        error={error?.fieldError('website')}
      />

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Annuler
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Enregistrement…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
