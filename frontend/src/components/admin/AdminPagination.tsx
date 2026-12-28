import { ChevronLeft, ChevronRight } from "lucide-react";

export default function AdminPagination({
  page,
  totalPages,
  total,
  label = "records",
  loading = false,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total?: number;
  label?: string;
  loading?: boolean;
  onPageChange: (next: number) => void;
}) {
  const safeTotalPages = Math.max(1, totalPages);
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
      <p>
        Page <strong className="text-slate-700">{page}</strong> of{" "}
        <strong className="text-slate-700">{safeTotalPages}</strong>
        {typeof total === "number" && (
          <span className="ml-2 text-slate-400">
            · {total.toLocaleString()} {label}
          </span>
        )}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= safeTotalPages || loading}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </footer>
  );
}
