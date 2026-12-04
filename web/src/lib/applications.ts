import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from './api';
import { COMPANIES_KEY } from './companies';
import type {
  Application,
  ApplicationDetail,
  ApplicationListItem,
  ApplicationStatus,
  Company,
  Note,
} from './types';

// Clés du cache de TanStack Query
export const APPLICATIONS_KEY = ['applications'];
export const applicationKey = (id: number) => ['application', id];

// ─── Lecture ─────────────────────────────────────────────────────────────────

export function useApplications() {
  return useQuery({
    queryKey: APPLICATIONS_KEY,
    queryFn: () => api<ApplicationListItem[]>('/applications'),
  });
}

export function useApplication(id: number) {
  return useQuery({
    queryKey: applicationKey(id),
    queryFn: () => api<ApplicationDetail>(`/applications/${id}`),
  });
}

// ─── Formulaire ──────────────────────────────────────────────────────────────

// Valeurs des champs du formulaire : des chaînes, comme les <input>
export interface ApplicationFormValues {
  position: string;
  status: ApplicationStatus;
  jobUrl: string;
  salary: string;
  appliedAt: string;
  followUpAt: string;
}

export const emptyApplicationForm: ApplicationFormValues = {
  position: '',
  status: 'wishlist',
  jobUrl: '',
  salary: '',
  appliedAt: '',
  followUpAt: '',
};

export function toFormValues(application: Application): ApplicationFormValues {
  return {
    position: application.position,
    status: application.status,
    jobUrl: application.jobUrl ?? '',
    salary: application.salary ?? '',
    appliedAt: application.appliedAt ?? '',
    followUpAt: application.followUpAt ?? '',
  };
}

// Champ vide → null : l'API vide alors la valeur en base
const orNull = (value: string) => (value.trim() === '' ? null : value.trim());

function toPayload(values: ApplicationFormValues) {
  return {
    position: values.position.trim(),
    status: values.status,
    jobUrl: orNull(values.jobUrl),
    salary: orNull(values.salary),
    appliedAt: orNull(values.appliedAt),
    followUpAt: orNull(values.followUpAt),
  };
}

// ─── Écriture ────────────────────────────────────────────────────────────────

// Crée la candidature. Si l'entreprise saisie n'existe pas encore, elle est créée d'abord.
export function useCreateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { companyName: string; values: ApplicationFormValues }) => {
      const name = input.companyName.trim();
      const matches = await api<Company[]>(`/companies?search=${encodeURIComponent(name)}`);
      const existing = matches.find((c) => c.name.toLowerCase() === name.toLowerCase());
      const company = existing ?? (await api<Company>('/companies', { method: 'POST', body: { name } }));

      return api<Application>('/applications', {
        method: 'POST',
        body: { companyId: company.id, ...toPayload(input.values) },
      });
    },
    onSuccess: () => {
      toast.success('Candidature ajoutée');
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY });
      queryClient.invalidateQueries({ queryKey: COMPANIES_KEY });
    },
  });
}

export function useUpdateApplication(id: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: ApplicationFormValues) =>
      api<Application>(`/applications/${id}`, { method: 'PATCH', body: toPayload(values) }),
    onSuccess: () => {
      toast.success('Modifications enregistrées');
      queryClient.invalidateQueries({ queryKey: applicationKey(id) });
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY });
    },
  });
}

export function useDeleteApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => api<void>(`/applications/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      toast.success('Candidature supprimée');
      queryClient.removeQueries({ queryKey: applicationKey(id) });
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY });
    },
    onError: (error) => toast.error(error.message),
  });
}

// Déplacement dans le kanban, en "optimistic update" : le tableau est mis à jour
// tout de suite à l'écran, sans attendre l'API. Si l'API échoue, on revient en arrière.
export function useMoveApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: number;
      status: ApplicationStatus;
      sortOrder: number;
      optimistic: ApplicationListItem[];
    }) =>
      api<Application>(`/applications/${input.id}/move`, {
        method: 'PATCH',
        body: { status: input.status, sortOrder: input.sortOrder },
      }),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: APPLICATIONS_KEY });
      const previous = queryClient.getQueryData<ApplicationListItem[]>(APPLICATIONS_KEY);
      queryClient.setQueryData(APPLICATIONS_KEY, input.optimistic);
      return { previous };
    },
    onError: (_error, _input, result) => {
      if (result?.previous) queryClient.setQueryData(APPLICATIONS_KEY, result.previous);
      toast.error("Le déplacement n'a pas pu être enregistré. Réessaie.");
    },
    onSettled: (_data, _error, input) => {
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY });
      queryClient.invalidateQueries({ queryKey: applicationKey(input.id) });
    },
  });
}

export function useAddNote(applicationId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) =>
      api<Note>(`/applications/${applicationId}/notes`, { method: 'POST', body: { content } }),
    onSuccess: () => {
      toast.success('Note ajoutée');
      queryClient.invalidateQueries({ queryKey: applicationKey(applicationId) });
    },
  });
}

export function useUpdateNote(applicationId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { noteId: number; content: string }) =>
      api<Note>(`/notes/${input.noteId}`, { method: 'PATCH', body: { content: input.content } }),
    onSuccess: () => {
      toast.success('Note modifiée');
      queryClient.invalidateQueries({ queryKey: applicationKey(applicationId) });
    },
  });
}

export function useDeleteNote(applicationId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (noteId: number) => api<void>(`/notes/${noteId}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Note supprimée');
      queryClient.invalidateQueries({ queryKey: applicationKey(applicationId) });
    },
    onError: (error) => toast.error(error.message),
  });
}
