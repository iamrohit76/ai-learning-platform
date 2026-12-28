import type { LucideIcon } from "lucide-react";

interface StudentMetricCardProps {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
  tone?: "indigo" | "cyan" | "emerald" | "amber" | "violet";
  trend?: number[];
  loading?: boolean;
}

const tones = {
  indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  cyan: "bg-cyan-50 text-cyan-700 ring-cyan-100",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  violet: "bg-violet-50 text-violet-700 ring-violet-100",
} as const;

const trendColors = {
  indigo: "#4f46e5",
  cyan: "#06b6d4",
  emerald: "#059669",
  amber: "#d97706",
  violet: "#7c3aed",
} as const;

function getTrendPath(values: number[]) {
  if (values.length < 2) return "";
  const minimum = Math.min(...values);
  const range = Math.max(...values) - minimum || 1;
  return values
    .map((value, index) => {
      const x = 2 + (index / (values.length - 1)) * 76;
      const y = 25 - ((value - minimum) / range) * 20;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export default function StudentMetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "indigo",
  trend,
  loading = false,
}: StudentMetricCardProps) {
  return (
    <article className="group min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-100 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-semibold text-slate-500 sm:text-[13px]">{label}</p>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ${tones[tone]}`}>
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex min-h-9 items-end justify-between gap-2">
        {loading ? (
          <span className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" aria-label={`Loading ${label}`} />
        ) : (
          <p className="truncate text-[1.55rem] font-bold tracking-tight text-slate-900 sm:text-[1.7rem]">{value}</p>
        )}
        {!loading && trend && trend.length > 1 && (
          <svg viewBox="0 0 80 28" className="mb-1 h-7 w-[72px] shrink-0 overflow-visible" role="img" aria-label={`${label} trend`}>
            <path d={getTrendPath(trend)} fill="none" stroke={trendColors[tone]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <p className="mt-1.5 truncate text-[11px] leading-5 text-slate-500 sm:text-xs">{detail}</p>
    </article>
  );
}
