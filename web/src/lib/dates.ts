import type { Application, ApplicationStatus } from './types';

// Les dates de l'API sont au format "2026-12-04" (sans heure ni fuseau)

export const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('fr-CH');

// Nombre de jours entre aujourd'hui et la date : négatif = passé, 0 = aujourd'hui
export function daysUntil(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const now = new Date();
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

// Une relance n'a de sens que tant que la candidature est en cours
const ACTIVE_STATUSES: ApplicationStatus[] = ['wishlist', 'applied', 'interview'];

export type FollowUpLevel = 'overdue' | 'today' | 'upcoming';

export function followUpOf(application: Pick<Application, 'followUpAt' | 'status'>) {
  if (!application.followUpAt || !ACTIVE_STATUSES.includes(application.status)) return null;

  const days = daysUntil(application.followUpAt);
  const level: FollowUpLevel = days < 0 ? 'overdue' : days === 0 ? 'today' : 'upcoming';
  return { level, days, date: application.followUpAt };
}

// Relance à faire maintenant : en retard ou aujourd'hui
export const needsFollowUp = (application: Pick<Application, 'followUpAt' | 'status'>) => {
  const followUp = followUpOf(application);
  return followUp !== null && followUp.level !== 'upcoming';
};
