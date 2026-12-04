import type { ReactNode } from 'react';

// Mise en page commune aux pages de connexion et d'inscription
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <p className="mb-2 text-center text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Job Tracker
        </p>
        <h1 className="mb-6 text-center text-2xl font-bold">{title}</h1>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">{children}</div>
      </div>
    </main>
  );
}
