import { useEffect, useRef, useState } from 'react';
import { useLogout } from '../lib/auth';
import type { User } from '../lib/types';

// "Simon Berthoud" → "SB", sinon la première lettre de l'e-mail
function initialsOf(user: User) {
  const source = user.name?.trim() || user.email;
  const words = source.split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : source[0];
  return letters.toUpperCase();
}

// Bouton avec les initiales qui ouvre un petit menu : nom, e-mail, déconnexion
export function UserMenu({ user }: { user: User }) {
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Fermeture en cliquant à côté ou avec Échap
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1 hover:bg-slate-100 sm:pl-3"
      >
        <span className="hidden max-w-40 truncate text-sm text-slate-700 sm:inline">
          {user.name ?? user.email}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
          {initialsOf(user)}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 rounded-xl bg-white p-2 shadow-lg ring-1 ring-slate-200"
        >
          <div className="border-b border-slate-100 px-3 pt-1 pb-3">
            {user.name && <p className="truncate text-sm font-medium">{user.name}</p>}
            <p className="truncate text-sm text-slate-500">{user.email}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
          >
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
