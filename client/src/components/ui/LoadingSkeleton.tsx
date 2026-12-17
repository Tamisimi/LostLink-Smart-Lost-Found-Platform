export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="ll-card overflow-hidden">
          <div className="h-44 animate-pulse bg-slate-200/70 dark:bg-slate-800" />
          <div className="space-y-2.5 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200/60 dark:bg-slate-800/80" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200/50 dark:bg-slate-800/60" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="ll-card h-20 animate-pulse bg-white dark:bg-slate-900/60" />
      ))}
    </div>
  )
}
