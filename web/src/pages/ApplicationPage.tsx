import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ApplicationFields } from '../components/ApplicationFields';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FollowUpBadge } from '../components/FollowUpBadge';
import { DetailSkeleton } from '../components/Skeletons';
import { Button, FormError, TextAreaField } from '../components/ui';
import { ApiError } from '../lib/api';
import {
  toFormValues,
  useAddNote,
  useApplication,
  useDeleteApplication,
  useDeleteNote,
  useUpdateApplication,
  useUpdateNote,
} from '../lib/applications';
import type { ApplicationDetail, Note } from '../lib/types';

export function ApplicationPage() {
  const id = Number(useParams().id);
  const { data: application, isPending, error } = useApplication(id);

  if (isPending) return <DetailSkeleton />;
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
      <title>{`${application.position} · Job Tracker`}</title>
      <BackLink />
      <div>
        <h1 className="text-2xl font-bold">{application.position}</h1>
        <p className="text-slate-600">
          {application.company.name}
          {application.company.location && ` · ${application.company.location}`}
        </p>
        <div className="mt-2">
          <FollowUpBadge application={application} />
        </div>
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
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(values);
  }

  function handleDelete() {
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
        <Button type="button" variant="danger" onClick={() => setConfirmOpen(true)}>
          Supprimer
        </Button>
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer cette candidature ?"
        message={`« ${application.position} » chez ${application.company.name} et ses notes seront supprimées. Cette action est définitive.`}
        pending={remove.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </form>
  );
}

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-CH', { dateStyle: 'medium', timeStyle: 'short' });

function NotesSection({ application }: { application: ApplicationDetail }) {
  const addNote = useAddNote(application.id);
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
            <NoteItem key={note.id} note={note} applicationId={application.id} />
          ))}
        </ul>
      )}
    </section>
  );
}

function NoteItem({ note, applicationId }: { note: Note; applicationId: number }) {
  const updateNote = useUpdateNote(applicationId);
  const deleteNote = useDeleteNote(applicationId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);

  function handleSave(event: FormEvent) {
    event.preventDefault();
    updateNote.mutate({ noteId: note.id, content: draft }, { onSuccess: () => setEditing(false) });
  }

  function handleCancel() {
    setDraft(note.content);
    setEditing(false);
  }

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={handleSave} className="space-y-2">
          <TextAreaField
            label="Modifier la note"
            required
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <FormError message={updateNote.error?.message} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={handleCancel}>
              Annuler
            </Button>
            <Button type="submit" disabled={updateNote.isPending || draft.trim() === ''}>
              Enregistrer
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex gap-4 py-3">
      <div className="flex-1">
        <p className="text-xs text-slate-400">{formatDateTime(note.createdAt)}</p>
        <p className="text-sm whitespace-pre-wrap">{note.content}</p>
      </div>
      <div className="flex gap-3 self-start text-xs">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-slate-400 hover:text-slate-900"
        >
          Modifier
        </button>
        <button
          type="button"
          onClick={() => deleteNote.mutate(note.id)}
          disabled={deleteNote.isPending}
          className="text-slate-400 hover:text-rose-600"
        >
          Supprimer
        </button>
      </div>
    </li>
  );
}
