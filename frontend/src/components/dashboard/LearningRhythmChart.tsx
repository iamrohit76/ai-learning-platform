import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface LearningRhythmPoint {
  date: string;
  day: string;
  accessed: number;
  completed: number;
}

interface LearningRhythmChartProps {
  data: LearningRhythmPoint[];
}

export default function LearningRhythmChart({ data }: LearningRhythmChartProps) {
  const dailyAverage = data.length
    ? data.reduce((sum, point) => sum + point.accessed, 0) / data.length
    : 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">Weekly activity &amp; rhythm</h2>
          <p className="mt-1 text-xs text-slate-500">Lessons opened and completed over the last seven days</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-indigo-500"/>Opened</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cyan-500"/>Completed</span>
        </div>
      </div>
      <div className="mt-5 h-[230px] min-w-0" role="img" aria-label="Area chart of lessons opened and completed each day">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="student-opened-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.19} />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="student-completed-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.17} />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#edf1f7" strokeDasharray="3 5" vertical={false} />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickMargin={9}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94a3b8", fontSize: 10 }}
              width={28}
            />
            <Tooltip
              contentStyle={{ border: "1px solid #e2e8f0", borderRadius: 12, boxShadow: "0 10px 28px rgba(15,23,42,.09)", fontSize: 12 }}
              labelStyle={{ color: "#0f172a", fontWeight: 600 }}
              formatter={(value, name) => [`${value} lesson${Number(value) === 1 ? "" : "s"}`, name]}
            />
            {dailyAverage > 0 && (
              <ReferenceLine y={dailyAverage} stroke="#94a3b8" strokeDasharray="4 4" />
            )}
            <Area
              type="monotone"
              dataKey="accessed"
              name="Opened"
              stroke="#4f46e5"
              strokeWidth={2.5}
              fill="url(#student-opened-fill)"
              activeDot={{ r: 4, fill: "#4f46e5", stroke: "#fff", strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="completed"
              name="Completed"
              stroke="#06b6d4"
              strokeWidth={2.5}
              fill="url(#student-completed-fill)"
              activeDot={{ r: 4, fill: "#06b6d4", stroke: "#fff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {dailyAverage > 0 && (
        <p className="mt-1 text-[10px] text-slate-400">
          Dashed line shows your daily average: {dailyAverage.toFixed(1)} lesson{dailyAverage === 1 ? "" : "s"} opened
        </p>
      )}
    </section>
  );
}
