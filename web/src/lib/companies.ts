import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from './api';
import type { Company } from './types';

export const COMPANIES_KEY = ['companies'];

export function useCompanies() {
  return useQuery({
    queryKey: COMPANIES_KEY,
    queryFn: () => api<Company[]>('/companies'),
  });
}

export interface CompanyFormValues {
  name: string;
  website: string;
  location: string;
}

export const emptyCompanyForm: CompanyFormValues = { name: '', website: '', location: '' };

export function toCompanyFormValues(company: Company): CompanyFormValues {
  return {
    name: company.name,
    website: company.website ?? '',
    location: company.location ?? '',
  };
}

const orNull = (value: string) => (value.trim() === '' ? null : value.trim());

function toPayload(values: CompanyFormValues) {
  return {
    name: values.name.trim(),
    website: orNull(values.website),
    location: orNull(values.location),
  };
}

export function useCreateCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: CompanyFormValues) =>
      api<Company>('/companies', { method: 'POST', body: toPayload(values) }),
    onSuccess: () => {
      toast.success('Entreprise ajoutée');
      queryClient.invalidateQueries({ queryKey: COMPANIES_KEY });
    },
  });
}

export function useUpdateCompany(id: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: CompanyFormValues) =>
      api<Company>(`/companies/${id}`, { method: 'PATCH', body: toPayload(values) }),
    onSuccess: () => {
      toast.success('Entreprise modifiée');
      queryClient.invalidateQueries({ queryKey: COMPANIES_KEY });
      // Le nom de l'entreprise apparaît sur les cartes et dans les pages de détail
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['application'] });
    },
  });
}

export function useDeleteCompany() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => api<void>(`/companies/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Entreprise supprimée');
      queryClient.invalidateQueries({ queryKey: COMPANIES_KEY });
      // Ses candidatures ont été supprimées en cascade
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.removeQueries({ queryKey: ['application'] });
    },
    onError: (error) => toast.error(error.message),
  });
}
