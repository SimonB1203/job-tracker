// Types des données renvoyées par l'API (voir docs/api.md)

export type ApplicationStatus = 'wishlist' | 'applied' | 'interview' | 'offer' | 'rejected';

// Colonnes du kanban, dans l'ordre d'affichage
export const STATUSES: { value: ApplicationStatus; label: string; dot: string }[] = [
  { value: 'wishlist', label: 'À postuler', dot: 'bg-slate-400' },
  { value: 'applied', label: 'Envoyée', dot: 'bg-blue-500' },
  { value: 'interview', label: 'Entretien', dot: 'bg-amber-500' },
  { value: 'offer', label: 'Offre', dot: 'bg-emerald-500' },
  { value: 'rejected', label: 'Refus', dot: 'bg-rose-500' },
];

export interface User {
  id: number;
  email: string;
  name: string | null;
  createdAt: string;
}

export interface Company {
  id: number;
  userId: number;
  name: string;
  website: string | null;
  location: string | null;
  createdAt: string;
}

export interface Application {
  id: number;
  userId: number;
  companyId: number;
  position: string;
  jobUrl: string | null;
  status: ApplicationStatus;
  salary: string | null;
  appliedAt: string | null;
  followUpAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

// Élément de GET /api/applications : la candidature + le nom de l'entreprise
export interface ApplicationListItem extends Application {
  company: { id: number; name: string };
}

export interface Note {
  id: number;
  applicationId: number;
  content: string;
  createdAt: string;
}

// Réponse de GET /api/applications/:id
export interface ApplicationDetail extends Application {
  company: Company;
  notes: Note[];
}
