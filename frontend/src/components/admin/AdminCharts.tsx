import { useState } from "react";
import type { DailyCount } from "../../services/adminAnalytics.service";

const CHART_COLORS = [
  "#4f46e5",
  "#2563eb",
  "#7c3aed",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
];

function formatShortDate(iso: string) {
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
}

export function AreaTrendChart({
  title,
  subtitle,
  data,
  color = "#4f46e5",
  valueLabel = "records",
}: {
  title: string;
  subtitle?: string;
  data: DailyCount[];
  color?: string;
  valueLabel?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 560;
  const height = 190;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const maxVal = Math.max(1, ...data.map((item) => item.count));

  const points = data.map((item, idx) => {
    const x = padL + (data.length > 1 ? (idx / (data.length - 1)) * innerW : innerW / 2);
    const y = padT + innerH - (item.count / maxVal) * innerH;
    return { x, y, ...item };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L${points[points.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${points[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`
      : "";

  const gradientId = `grad-${title.replace(/[^a-z0-9]/gi, "").toLowerCase()}`;
  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const activePoint = hovered !== null ? points[hovered] : null;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-slate-900">{total.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400">total in range</p>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">No data available for this range.</p>
      ) : (
        <div className="relative mt-4">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-48 w-full overflow-visible"
            role="img"
            aria-label={`${title} trend chart`}
            onMouseLeave={() => setHovered(null)}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.22" />
                <stop offset="100%" stopColor={color} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {yTicks.map((tick) => {
              const y = padT + innerH - (tick / maxVal) * innerH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray={tick === 0 ? undefined : "4 4"}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#94a3b8"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2.25"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {activePoint && (
              <>
                <line
                  x1={activePoint.x}
                  x2={activePoint.x}
                  y1={padT}
                  y2={padT + innerH}
                  stroke={color}
                  strokeOpacity="0.35"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r="4.5"
                  fill="#ffffff"
                  stroke={color}
                  strokeWidth="2.5"
                />
              </>
            )}

            {points.map((point, idx) => (
              <rect
                key={point.date}
                x={point.x - innerW / Math.max(1, points.length * 2)}
                y={padT}
                width={Math.max(6, innerW / Math.max(1, points.length))}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHovered(idx)}
              />
            ))}

            <text x={padL} y={height - 6} fontSize="10" fill="#94a3b8">
              {formatShortDate(data[0].date)}
            </text>
            {data.length > 2 && (
              <text x={padL + innerW / 2} y={height - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">
                {formatShortDate(data[Math.floor(data.length / 2)].date)}
              </text>
            )}
            <text x={width - padR} y={height - 6} textAnchor="end" fontSize="10" fill="#94a3b8">
              {formatShortDate(data[data.length - 1].date)}
            </text>
          </svg>

          {activePoint && (
            <div className="pointer-events-none absolute right-2 top-0 rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-md">
              <p className="font-semibold">{formatShortDate(activePoint.date)}</p>
              <p className="text-slate-200">
                {activePoint.count} {valueLabel}
              </p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function BarComparisonChart({
  title,
  subtitle,
  data,
  color = "#2563eb",
  valueLabel = "count",
}: {
  title: string;
  subtitle?: string;
  data: Array<{ label: string; value: number }>;
  color?: string;
  valueLabel?: string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}

      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">No data recorded yet.</p>
      ) : (
        <div className="mt-5 space-y-3">
          {data.map((item, idx) => {
            const pct = Math.max(item.value > 0 ? 4 : 0, (item.value / maxVal) * 100);
            return (
              <div key={`${item.label}-${idx}`}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-slate-700" title={item.label}>
                    {item.label}
                  </span>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {item.value.toLocaleString()} {valueLabel}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

export function DonutDistributionChart({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: Array<{ label: string; value: number; color?: string }>;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce<
    Array<{ label: string; value: number; color: string; dash: number; offset: number }>
  >((acc, item, index) => {
    const prevUsed = acc.reduce((sum, s) => sum + s.dash, 0);
    const dash = total > 0 ? (item.value / total) * circumference : 0;
    acc.push({
      label: item.label,
      value: item.value,
      color: item.color || CHART_COLORS[index % CHART_COLORS.length],
      dash,
      offset: -prevUsed,
    });
    return acc;
  }, []);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}

      {total === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">No records available yet.</p>
      ) : (
        <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="18"
              />
              {segments.map((seg) =>
                seg.value > 0 ? (
                  <circle
                    key={seg.label}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                    strokeDashoffset={seg.offset}
                  >
                    <title>{`${seg.label}: ${seg.value}`}</title>
                  </circle>
                ) : null
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-900">{total.toLocaleString()}</span>
              <span className="text-[11px] font-medium text-slate-400">total</span>
            </div>
          </div>

          <ul className="w-full flex-1 space-y-2.5">
            {segments.map((seg) => {
              const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
              return (
                <li key={seg.label} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate text-slate-600">{seg.label}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {seg.value.toLocaleString()}{" "}
                    <span className="text-xs font-normal text-slate-400">({pct}%)</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}

export function ActivityOverlayChart({
  title,
  subtitle,
  series,
}: {
  title: string;
  subtitle?: string;
  series: Array<{ label: string; color: string; data: DailyCount[] }>;
}) {
  const width = 560;
  const height = 200;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const dates = series[0]?.data.map((d) => d.date) ?? [];
  const maxVal = Math.max(
    1,
    ...series.flatMap((s) => s.data.map((d) => d.count))
  );
  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {dates.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">No activity data available.</p>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="mt-4 h-52 w-full" role="img" aria-label={title}>
          {yTicks.map((tick) => {
            const y = padT + innerH - (tick / maxVal) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={tick === 0 ? undefined : "4 4"}
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
                  {tick}
                </text>
              </g>
            );
          })}

          {series.map((s) => {
            const d = s.data
              .map((pt, idx) => {
                const x = padL + (s.data.length > 1 ? (idx / (s.data.length - 1)) * innerW : innerW / 2);
                const y = padT + innerH - (pt.count / maxVal) * innerH;
                return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(" ");
            return (
              <path
                key={s.label}
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          <text x={padL} y={height - 6} fontSize="10" fill="#94a3b8">
            {formatShortDate(dates[0])}
          </text>
          {dates.length > 2 && (
            <text x={padL + innerW / 2} y={height - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">
              {formatShortDate(dates[Math.floor(dates.length / 2)])}
            </text>
          )}
          <text x={width - padR} y={height - 6} textAnchor="end" fontSize="10" fill="#94a3b8">
            {formatShortDate(dates[dates.length - 1])}
          </text>
        </svg>
      )}
    </article>
  );
}
