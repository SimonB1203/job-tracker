import { SelectField, TextField } from './ui';
import type { ApiError } from '../lib/api';
import type { ApplicationFormValues } from '../lib/applications';
import { STATUSES } from '../lib/types';

// Champs communs au formulaire de création et à celui de la page de détail
export function ApplicationFields({
  values,
  onChange,
  error,
}: {
  values: ApplicationFormValues;
  onChange: (values: ApplicationFormValues) => void;
  error?: ApiError;
}) {
  // Met à jour un seul champ en gardant les autres
  const set = <K extends keyof ApplicationFormValues>(field: K, value: ApplicationFormValues[K]) =>
    onChange({ ...values, [field]: value });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        label="Poste"
        required
        className="sm:col-span-2"
        value={values.position}
        onChange={(e) => set('position', e.target.value)}
        error={error?.fieldError('position')}
      />
      <SelectField
        label="Statut"
        options={STATUSES.map((s) => ({ value: s.value, label: s.label }))}
        value={values.status}
        onChange={(e) => set('status', e.target.value as ApplicationFormValues['status'])}
      />
      <TextField
        label="Salaire"
        placeholder="ex. 85–95k CHF"
        value={values.salary}
        onChange={(e) => set('salary', e.target.value)}
        error={error?.fieldError('salary')}
      />
      <TextField
        label="Lien vers l'annonce"
        type="url"
        placeholder="https://"
        className="sm:col-span-2"
        value={values.jobUrl}
        onChange={(e) => set('jobUrl', e.target.value)}
        error={error?.fieldError('jobUrl')}
      />
      <TextField
        label="Date d'envoi"
        type="date"
        value={values.appliedAt}
        onChange={(e) => set('appliedAt', e.target.value)}
        error={error?.fieldError('appliedAt')}
      />
      <TextField
        label="Date de relance"
        type="date"
        value={values.followUpAt}
        onChange={(e) => set('followUpAt', e.target.value)}
        error={error?.fieldError('followUpAt')}
      />
    </div>
  );
}
