import { useState } from 'react';
import { KanbanBoard } from '../components/KanbanBoard';
import { NewApplicationDialog } from '../components/NewApplicationDialog';
import { BoardSkeleton } from '../components/Skeletons';
import { Button, FormError } from '../components/ui';
import { useApplications } from '../lib/applications';
import { followUpOf, needsFollowUp } from '../lib/dates';
import type { ApplicationListItem } from '../lib/types';

// Recherche insensible aux majuscules et aux accents : "developpeur" trouve "Développeur"
const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

export function BoardPage() {
  const { data: applications, isPending, error } = useApplications();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [onlyFollowUps, setOnlyFollowUps] = useState(false);

  if (isPending) return <BoardSkeleton />;
  if (error) return <FormError message={error.message} />;

  const openDialog = () => setDialogOpen(true);
  const dialog = <NewApplicationDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />;

  // Nouveau compte : on explique comment démarrer plutôt qu'afficher 5 colonnes vides
  if (applications.length === 0) {
    return (
      <>
        <title>Tableau · Job Tracker</title>
        <EmptyBoard onAdd={openDialog} />
        {dialog}
      </>
    );
  }

  const query = normalize(search.trim());
  const filtersActive = query !== '' || onlyFollowUps;

  const matches = (a: ApplicationListItem) =>
    (query === '' || normalize(`${a.position} ${a.company.name}`).includes(query)) &&
    (!onlyFollowUps || needsFollowUp(a));
  const visible = filtersActive ? applications.filter(matches) : applications;

  const overdue = applications.filter((a) => followUpOf(a)?.level === 'overdue').length;
  const today = applications.filter((a) => followUpOf(a)?.level === 'today').length;

  return (
    <div>
      <title>Tableau · Job Tracker</title>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mes candidatures</h1>
          <p className="text-sm text-slate-500">
            {plural(applications.length, 'candidature')}
            <span className="hidden lg:inline"> · Glisse les cartes d'une colonne à l'autre.</span>
          </p>
        </div>
        <Button onClick={openDialog}>+ Nouvelle candidature</Button>
      </div>

      {/* Rappel des relances à faire */}
      {(overdue > 0 || today > 0) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <p>
            <span aria-hidden="true">⏰ </span>
            {[
              overdue > 0 && `${plural(overdue, 'relance')} en retard`,
              today > 0 && `${plural(today, 'relance')} à faire aujourd'hui`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <button
            type="button"
            onClick={() => setOnlyFollowUps(!onlyFollowUps)}
            className="font-medium underline"
          >
            {onlyFollowUps ? 'Tout afficher' : 'Voir uniquement ces candidatures'}
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Rechercher"
          placeholder="Rechercher un poste ou une entreprise…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
        />
        {filtersActive && (
          <>
            <span className="text-sm text-slate-500">
              {plural(visible.length, 'résultat')} · glisser-déposer désactivé pendant le filtrage
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setOnlyFollowUps(false);
              }}
              className="text-sm font-medium underline"
            >
              Effacer les filtres
            </button>
          </>
        )}
      </div>

      <KanbanBoard applications={visible} dragDisabled={filtersActive} />
      {dialog}
    </div>
  );
}

function EmptyBoard({ onAdd }: { onAdd: () => void }) {
  const steps = [
    ['Ajoute une candidature', "Le poste, l'entreprise, le lien de l'annonce."],
    ['Fais-la avancer', 'Glisse la carte de « À postuler » jusqu’à « Offre ».'],
    ['Ne rate aucune relance', 'Indique une date de relance : on te la rappelle ici.'],
  ];

  return (
    <div className="mx-auto max-w-2xl py-12 text-center">
      <p className="text-5xl" aria-hidden="true">
        📋
      </p>
      <h1 className="mt-4 text-2xl font-bold">Bienvenue sur ton tableau de candidatures</h1>
      <p className="mt-2 text-slate-600">
        Suis toutes tes candidatures au même endroit, de l'envoi jusqu'à l'offre.
      </p>
      <Button onClick={onAdd} className="mt-6">
        + Ajouter ma première candidature
      </Button>

      <ol className="mt-10 grid gap-4 text-left sm:grid-cols-3">
        {steps.map(([title, text], index) => (
          <li key={title} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-semibold text-slate-400">Étape {index + 1}</p>
            <p className="mt-1 font-medium">{title}</p>
            <p className="mt-1 text-sm text-slate-500">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
