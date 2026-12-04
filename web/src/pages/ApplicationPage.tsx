import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ApplicationFields } from '../components/ApplicationFields';
import { Button, FormError, Spinner, TextAreaField } from '../components/ui';
import { ApiError } from '../lib/api';
import {
  toFormValues,
  useAddNote,
  useApplication,
  useDeleteApplication,
  useDeleteNote,
  useUpdateApplication,
} from '../lib/applications';
import type { ApplicationDetail } from '../lib/types';

export function ApplicationPage() {
  const id = Number(useParams().id);
  const { data: application, isPending, error } = useApplication(id);

  if (isPending) return <Spinner />;
  if (error) {
    return (
      <div className="space-y-4">
        <FormError message={error.message} />
        <BackLink />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink />
      <div>
        <h1 className="text-2xl font-bold">{application.position}</h1>
        <p className="text-slate-600">
          {application.company.name}
          {application.company.location && ` · ${application.company.location}`}
        </p>
        {application.jobUrl && (
          <a
            href={application.jobUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-blue-700 underline"
          >
            Voir l'annonce
          </a>
        )}
      </div>

      {/* key : le formulaire repart des données à jour après chaque enregistrement */}
      <EditApplicationForm key={application.updatedAt} application={application} />
      <NotesSection application={application} />
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/" className="text-sm text-slate-500 hover:text-slate-900">
      ← Retour au tableau
    </Link>
  );
}

function EditApplicationForm({ application }: { application: ApplicationDetail }) {
  const navigate = useNavigate();
  const update = useUpdateApplication(application.id);
  const remove = useDeleteApplication();
  const [values, setValues] = useState(() => toFormValues(application));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(values);
  }

  function handleDelete() {
    if (!window.confirm('Supprimer cette candidature et ses notes ?')) return;
    remove.mutate(application.id, { onSuccess: () => navigate('/') });
  }

  const error = update.error instanceof ApiError ? update.error : undefined;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
    >
      <h2 className="font-semibold">Informations</h2>
      <FormError message={error?.code === 'VALIDATION_ERROR' ? undefined : update.error?.message} />
      <ApplicationFields values={values} onChange={setValues} error={error} />

      <div className="flex items-center justify-between pt-2">
        <Button type="button" variant="danger" onClick={handleDelete} disabled={remove.isPending}>
          Supprimer
        </Button>
        <div className="flex items-center gap-3">
          {update.isSuccess && <span className="text-sm text-emerald-600">Enregistré ✓</span>}
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>
    </form>
  );
}

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-CH', { dateStyle: 'medium', timeStyle: 'short' });

function NotesSection({ application }: { application: ApplicationDetail }) {
  const addNote = useAddNote(application.id);
  const deleteNote = useDeleteNote(application.id);
  const [content, setContent] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    addNote.mutate(content, { onSuccess: () => setContent('') });
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-semibold">Notes</h2>

      <form onSubmit={handleSubmit} className="space-y-2">
        <TextAreaField
          label="Nouvelle note"
          placeholder="Préparation, compte-rendu d'entretien, contact…"
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <FormError message={addNote.error?.message} />
        <div className="flex justify-end">
          <Button type="submit" disabled={addNote.isPending || content.trim() === ''}>
            Ajouter la note
          </Button>
        </div>
      </form>

      {application.notes.length === 0 ? (
        <p className="text-sm text-slate-400">Pas encore de note.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {application.notes.map((note) => (
            <li key={note.id} className="flex gap-4 py-3">
              <div className="flex-1">
                <p className="text-xs text-slate-400">{formatDateTime(note.createdAt)}</p>
                <p className="text-sm whitespace-pre-wrap">{note.content}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteNote.mutate(note.id)}
                className="self-start text-xs text-slate-400 hover:text-rose-600"
                aria-label="Supprimer la note"
              >
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
