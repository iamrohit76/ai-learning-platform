import { useCallback, useState } from "react";
import {
  Award,
  Flame,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  getGlobalLeaderboard,
  type GamificationProfile,
  type LeaderboardEntry,
  type StudentAchievement,
} from "../../services/studentPortal.service";

type MilestoneTab = "achievements" | "leaderboard";

interface StudentMilestonesProps {
  gamification: GamificationProfile | null;
  achievements: StudentAchievement[] | null;
  loading: boolean;
}

const metricIcons = [Zap, Trophy, Flame, Award] as const;

export default function StudentMilestones({
  gamification,
  achievements,
  loading,
}: StudentMilestonesProps) {
  const [tab, setTab] = useState<MilestoneTab>("achievements");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [leaderboardLoaded, setLeaderboardLoaded] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError("");
    try {
      const response = await getGlobalLeaderboard(1, 4);
      setLeaderboard(response.leaderboard);
      setLeaderboardLoaded(true);
    } catch (error) {
      setLeaderboardLoaded(true);
      setLeaderboardError(
        error instanceof Error ? error.message : "Leaderboard could not be loaded."
      );
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const unlockedCount = achievements?.filter((item) => item.isUnlocked).length ?? 0;
  const metrics = [
    { label: "Total XP", value: gamification?.totalXP ?? "—" },
    { label: "Current level", value: gamification?.level ?? "—" },
    { label: "Learning streak", value: gamification ? `${gamification.currentStreak} days` : "—" },
    { label: "Achievements", value: achievements ? `${unlockedCount} / ${achievements.length}` : "—" },
  ];
  const unlockedAchievements = achievements?.filter((item) => item.isUnlocked).slice(0, 3) ?? [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">Learning milestones</h2>
          <p className="mt-1 text-xs text-slate-500">Celebrate your progress and consistency</p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1" role="tablist" aria-label="Learning milestones">
          {(["achievements", "leaderboard"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => {
                setTab(item);
                if (item === "leaderboard" && !leaderboardLoaded && !leaderboardLoading) {
                  void loadLeaderboard();
                }
              }}
              className={`rounded-md px-2.5 py-1.5 text-[10px] font-semibold capitalize transition sm:px-3 ${tab === item ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {tab === "achievements" ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {metrics.map((metric, index) => {
              const Icon = metricIcons[index];
              return (
                <div key={metric.label} className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-100">
                    <Icon size={15} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] text-slate-500">{metric.label}</p>
                    {loading ? <span className="mt-1 block h-4 w-12 animate-pulse rounded bg-slate-200"/> : <p className="mt-0.5 truncate text-sm font-bold text-slate-900">{metric.value}</p>}
                  </div>
                </div>
              );
            })}
          </div>
          {unlockedAchievements.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {unlockedAchievements.map((achievement) => (
                <span key={achievement._id} title={achievement.description} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800">
                  <Award size={12} className="shrink-0" />
                  <span className="truncate">{achievement.name}</span>
                </span>
              ))}
            </div>
          )}
          {!loading && achievements?.length === 0 && (
            <p className="mt-4 text-xs text-slate-500">Achievements will appear here as you reach learning milestones.</p>
          )}
        </>
      ) : (
        <div className="mt-5">
          {leaderboardLoading ? (
            <div className="flex h-32 items-center justify-center gap-2 text-xs text-slate-500"><LoaderCircle size={16} className="animate-spin text-indigo-600"/>Loading leaderboard…</div>
          ) : leaderboardError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p role="alert">{leaderboardError}</p>
              <button type="button" onClick={() => void loadLeaderboard()} className="mt-2 inline-flex items-center gap-1.5 font-semibold text-amber-900 hover:underline"><RefreshCw size={13}/>Try again</button>
            </div>
          ) : leaderboard.length ? (
            <ol className="space-y-2">
              {leaderboard.map((entry) => (
                <li key={entry.studentId} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold ${entry.rank === 1 ? "bg-amber-100 text-amber-700" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>{entry.rank}</span>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-800">{entry.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-indigo-700"><Sparkles size={12}/>{entry.totalXP.toLocaleString()} XP</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">No leaderboard entries are available yet.</p>
          )}
        </div>
      )}
    </section>
  );
}
