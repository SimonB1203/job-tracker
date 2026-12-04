import { Link, NavLink, Navigate, Outlet } from 'react-router';
import { Spinner } from '../components/ui';
import { UserMenu } from '../components/UserMenu';
import { useMe } from '../lib/auth';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-2.5 py-1.5 text-sm font-medium transition sm:px-3 ${
    isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-900'
  }`;

// Mise en page des pages réservées aux utilisateurs connectés.
// Si personne n'est connecté, redirige vers /login.
export function AppLayout() {
  const { data: user, isPending } = useMe();

  if (isPending) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:gap-6">
          <Link to="/" className="shrink-0 text-lg font-bold">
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
          <div className="ml-auto">
            <UserMenu user={user} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
