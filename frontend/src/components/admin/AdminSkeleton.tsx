export function AdminKpiSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-200" />
          <div className="mt-4 h-3.5 w-24 rounded bg-slate-200" />
          <div className="mt-2 h-7 w-16 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function AdminTableSkeleton({ rows = 6, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="animate-pulse divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: cols }).map((__, colIndex) => (
            <div
              key={colIndex}
              className={`h-4 rounded bg-slate-100 ${colIndex === 0 ? "w-1/4 bg-slate-200" : "flex-1"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AdminChartSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="h-4 w-40 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-56 rounded bg-slate-100" />
      <div className="mt-6 h-48 rounded-xl bg-slate-100" />
    </div>
  );
}
