import type { LucideIcon } from "lucide-react";

export default function AdminStatCard({
  icon: Icon,
  title,
  value,
  detail,
  accent = "indigo",
}: {
  icon: LucideIcon;
  title: string;
  value: string | number;
  detail?: string;
  accent?: "indigo" | "blue" | "emerald" | "amber" | "rose" | "violet";
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    violet: "bg-violet-50 text-violet-600",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors[accent]}`}>
          <Icon size={20} />
        </div>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {detail && <p className="mt-1.5 text-xs text-slate-500">{detail}</p>}
    </article>
  );
}
