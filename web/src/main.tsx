import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter } from 'react-router';
import { Toaster } from 'sonner';
import { ApiError } from './lib/api';
import { ME_KEY } from './lib/auth';
import { AppLayout } from './pages/AppLayout';
import { ApplicationPage } from './pages/ApplicationPage';
import { BoardPage } from './pages/BoardPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import './index.css';

const queryClient: QueryClient = new QueryClient({
  // Si une requête répond 401 (session expirée), on considère l'utilisateur
  // comme déconnecté : AppLayout le renverra vers /login.
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        queryClient.setQueryData(ME_KEY, null);
      }
    },
  }),
});

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <BoardPage /> },
      { path: 'applications/:id', element: <ApplicationPage /> },
      { path: 'companies', element: <CompaniesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="bottom-right" richColors closeButton />
    </QueryClientProvider>
  </StrictMode>,
);
