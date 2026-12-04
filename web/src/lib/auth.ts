import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError, api } from './api';
import type { User } from './types';

export const ME_KEY = ['me'];

// L'utilisateur connecté, ou null si personne ne l'est.
// Mis en cache : toutes les pages qui l'utilisent partagent la même requête.
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await api<User>('/auth/me');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: Infinity,
    retry: false,
  });
}

interface Credentials {
  email: string;
  password: string;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Credentials) => api<User>('/auth/login', { method: 'POST', body: input }),
    onSuccess: (user) => queryClient.setQueryData(ME_KEY, user),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Credentials & { name?: string }) =>
      api<User>('/auth/register', { method: 'POST', body: input }),
    onSuccess: (user) => {
      toast.success('Bienvenue ! Ton compte est créé.');
      queryClient.setQueryData(ME_KEY, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      // On oublie toutes les données de l'utilisateur précédent
      queryClient.clear();
      queryClient.setQueryData(ME_KEY, null);
    },
  });
}
