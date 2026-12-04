import { followUpOf, formatDate } from '../lib/dates';
import type { Application } from '../lib/types';

const styles = {
  overdue: 'bg-rose-50 text-rose-700 ring-rose-200',
  today: 'bg-amber-50 text-amber-800 ring-amber-200',
  upcoming: 'bg-slate-50 text-slate-500 ring-slate-200',
};

// Badge de relance : rouge si en retard, orange si aujourd'hui, gris sinon
export function FollowUpBadge({
  application,
}: {
  application: Pick<Application, 'followUpAt' | 'status'>;
}) {
  const followUp = followUpOf(application);
  if (!followUp) return null;

  const label =
    followUp.level === 'overdue'
      ? `Relance en retard de ${-followUp.days} j`
      : followUp.level === 'today'
        ? "Relancer aujourd'hui"
        : `Relance le ${formatDate(followUp.date)}`;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${styles[followUp.level]}`}
    >
      {label}
    </span>
  );
}
