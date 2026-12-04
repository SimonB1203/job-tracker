import { Link, Navigate, Outlet } from 'react-router';
import { Button, Spinner } from '../components/ui';
import { useLogout, useMe } from '../lib/auth';

// Mise en page des pages réservées aux utilisateurs connectés.
// Si personne n'est connecté, redirige vers /login.
export function AppLayout() {
  const { data: user, isPending } = useMe();
  const logout = useLogout();

  if (isPending) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold">
            Job Tracker
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:inline">{user.name ?? user.email}</span>
            <Button variant="secondary" onClick={() => logout.mutate()} disabled={logout.isPending}>
              Se déconnecter
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
