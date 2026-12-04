import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <title>Page introuvable · Job Tracker</title>
      <p className="text-5xl font-bold text-slate-300">404</p>
      <h1 className="text-xl font-bold">Page introuvable</h1>
      <p className="text-sm text-slate-500">Cette page n'existe pas ou a été supprimée.</p>
      <Link to="/" className="text-sm font-medium underline">
        Retour au tableau
      </Link>
    </div>
  );
}
