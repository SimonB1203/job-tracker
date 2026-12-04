import { Link, NavLink, Navigate, Outlet } from 'react-router';
import { Button, Spinner } from '../components/ui';
import { useLogout, useMe } from '../lib/auth';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-900'
  }`;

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
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          <Link to="/" className="text-lg font-bold">
            Job Tracker
          </Link>
          <nav className="flex gap-1">
            {/* end : "Tableau" n'est actif que sur "/" exactement */}
            <NavLink to="/" end className={navLinkClass}>
              Tableau
            </NavLink>
            <NavLink to="/companies" className={navLinkClass}>
              Entreprises
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3">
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
