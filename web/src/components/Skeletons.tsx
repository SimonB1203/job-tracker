// Squelettes de chargement : la forme de la page apparaît tout de suite,
// ce qui paraît plus rapide qu'un spinner et évite que la page "saute".

function Bar({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200 ${className}`} />;
}

export function BoardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement du tableau">
      <Bar className="mb-2 h-7 w-56" />
      <Bar className="mb-6 h-4 w-72" />
      <div className="flex gap-4 overflow-hidden lg:grid lg:grid-cols-5">
        {[3, 2, 2, 1, 1].map((cards, column) => (
          <div key={column} className="w-72 shrink-0 space-y-2 rounded-xl bg-slate-100 p-3 lg:w-auto">
            <Bar className="mb-3 h-4 w-24" />
            {Array.from({ length: cards }, (_, i) => (
              <div key={i} className="space-y-2 rounded-lg bg-white p-3 ring-1 ring-slate-200">
                <Bar className="h-4 w-3/4" />
                <Bar className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6" aria-busy="true" aria-label="Chargement">
      <Bar className="h-4 w-32" />
      <div className="space-y-2">
        <Bar className="h-7 w-2/3" />
        <Bar className="h-4 w-1/3" />
      </div>
      <div className="grid gap-4 rounded-2xl bg-white p-6 ring-1 ring-slate-200 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Bar className="h-3 w-20" />
            <Bar className="h-9 w-full" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
        <Bar className="h-4 w-16" />
        <Bar className="h-20 w-full" />
      </div>
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement">
      <Bar className="mb-2 h-7 w-40" />
      <Bar className="mb-6 h-4 w-80" />
      <div className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex gap-6 px-4 py-4">
            <Bar className="h-4 w-1/4" />
            <Bar className="h-4 w-1/6" />
            <Bar className="h-4 w-1/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
