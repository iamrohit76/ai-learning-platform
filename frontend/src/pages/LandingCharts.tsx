import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";

const activityPreview = [
  { day: "Mon", focus: 2.4, progress: 1.7 },
  { day: "Tue", focus: 3.2, progress: 2.2 },
  { day: "Wed", focus: 2.7, progress: 2.9 },
  { day: "Thu", focus: 4.1, progress: 3.1 },
  { day: "Fri", focus: 3.5, progress: 3.8 },
  { day: "Sat", focus: 4.7, progress: 4.1 },
  { day: "Sun", focus: 4.3, progress: 4.8 },
];

type LandingChartsProps = {
  variant: "compact" | "large";
};

function LandingCharts({ variant }: LandingChartsProps) {
  const large = variant === "large";

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={activityPreview}
        margin={{ top: large ? 12 : 8, right: large ? 5 : 3, left: large ? -24 : -25, bottom: 0 }}
      >
        <defs>
          <linearGradient id={large ? "lsLargeFill" : "lsFocusFill"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={large ? "#4f46e5" : "#6257e8"} stopOpacity={large ? 0.17 : 0.2} />
            <stop offset="100%" stopColor={large ? "#4f46e5" : "#6257e8"} stopOpacity={0} />
          </linearGradient>
          {!large && (
            <linearGradient id="lsProgressFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
            </linearGradient>
          )}
        </defs>
        <CartesianGrid
          stroke={large ? "#edf0f6" : "#edf0f7"}
          strokeDasharray={large ? "3 5" : undefined}
          vertical={false}
        />
        <XAxis
          dataKey="day"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#94a3b8", fontSize: large ? 11 : 10 }}
        />
        <Tooltip
          contentStyle={{
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            boxShadow: large ? undefined : "0 8px 25px rgba(15,23,42,.08)",
            fontSize: 12,
          }}
          labelStyle={{ color: "#475569", fontWeight: 600 }}
        />
        <Area
          type="monotone"
          dataKey="focus"
          name={large ? "Learning activity" : "Focus"}
          stroke={large ? "#4f46e5" : "#6257e8"}
          strokeWidth={large ? 3 : 2.5}
          fill={`url(#${large ? "lsLargeFill" : "lsFocusFill"})`}
          activeDot={large ? { r: 5, strokeWidth: 0, fill: "#4f46e5" } : undefined}
        />
        {!large && (
          <Area
            type="monotone"
            dataKey="progress"
            name="Progress"
            stroke="#06b6d4"
            strokeWidth={2.5}
            fill="url(#lsProgressFill)"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default LandingCharts;
