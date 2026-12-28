import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Flame, LoaderCircle, RefreshCw, Sparkles, Trophy, Zap } from "lucide-react";
import { getAchievementCatalog, getGamificationProfile, getStudentRewards, type GamificationProfile, type StudentAchievement, type StudentReward } from "../services/studentPortal.service";

export default function StudentAchievements() {
  const [profile, setProfile] = useState<GamificationProfile | null>(null);
  const [achievements, setAchievements] = useState<StudentAchievement[]>([]);
  const [rewards, setRewards] = useState<StudentReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [profileResult, achievementResult, rewardResult] = await Promise.allSettled([
      getGamificationProfile(),
      getAchievementCatalog(),
      getStudentRewards(),
    ]);
    if (profileResult.status === "fulfilled") setProfile(profileResult.value);
    if (achievementResult.status === "fulfilled") setAchievements(achievementResult.value);
    if (rewardResult.status === "fulfilled") setRewards(rewardResult.value.rewards);
    const failures = [profileResult, achievementResult, rewardResult].filter((result) => result.status === "rejected");
    if (failures.length) setError("Some achievement or reward details could not be loaded. Retry to refresh the data.");
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading) return <div className="flex min-h-72 items-center justify-center gap-3 text-sm text-slate-500"><LoaderCircle className="animate-spin text-indigo-600"/>Loading your achievements…</div>;

  const unlocked = achievements.filter((item) => item.isUnlocked);
  const locked = achievements.filter((item) => !item.isUnlocked);

  return <div className="mx-auto max-w-7xl space-y-7">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Award size={16}/>Learning milestones</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Achievements</h1><p className="mt-2 text-slate-600">Your progress, rewards, and milestones earned through learning.</p></div><Link to="/student/leaderboard" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">View leaderboard</Link></header>
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><span>{error}</span><button onClick={() => void load()} className="inline-flex items-center gap-2 font-semibold"><RefreshCw size={15}/>Retry</button></div>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Zap} title="Total XP" value={profile?.totalXP ?? "—"} detail="Earned from completed learning activities"/>
      <Metric icon={Trophy} title="Level" value={profile?.level ?? "—"} detail={`Points: ${profile?.totalPoints ?? "—"}`}/>
      <Metric icon={Flame} title="Current streak" value={profile ? `${profile.currentStreak} days` : "—"} detail={`Longest: ${profile?.longestStreak ?? "—"} days`}/>
      <Metric icon={Award} title="Achievements" value={`${unlocked.length} / ${achievements.length}`} detail="Unlocked milestones"/>
    </section>
    <section><div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-bold text-slate-900">Unlocked</h2><p className="mt-1 text-sm text-slate-500">Milestones recorded from your student activity.</p></div></div>{unlocked.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{unlocked.map((item) => <AchievementCard key={item._id} item={item}/>)}</div> : <Empty text="No achievements unlocked yet. Complete lessons and quizzes to earn milestones."/>}</section>
    <section><div className="mb-4"><h2 className="text-xl font-bold text-slate-900">Next milestones</h2><p className="mt-1 text-sm text-slate-500">Requirements are based on your recorded learning activity.</p></div>{locked.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{locked.map((item) => <AchievementCard key={item._id} item={item}/>)}</div> : achievements.length ? <Empty text="You have unlocked all available achievements."/> : <Empty text="No active achievements are currently configured."/>}</section>
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5"><h2 className="font-bold text-slate-900">Reward history</h2><p className="mt-1 text-sm text-slate-500">XP and points awarded by the platform.</p></div>{rewards.length ? <div className="divide-y divide-slate-100">{rewards.map((reward) => <article key={reward._id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"><div><p className="text-sm font-semibold text-slate-800">{reward.description}</p><p className="mt-1 text-xs text-slate-500">{reward.course?.title ? `${reward.course.title} · ` : ""}{new Date(reward.createdAt).toLocaleDateString()}</p></div><div className="flex gap-2 text-xs font-bold"><span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">+{reward.xp} XP</span><span className="rounded-full bg-amber-50 px-3 py-1 text-amber-800">+{reward.points} points</span></div></article>)}</div> : <Empty text="No rewards recorded yet."/>}</section>
  </div>;
}

function Metric({ icon: Icon, title, value, detail }: { icon: typeof Award; title: string; value: string | number; detail: string }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={20}/></div><Sparkles size={16} className="text-slate-300"/></div><p className="mt-4 text-sm text-slate-500">{title}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></article>;
}

function AchievementCard({ item }: { item: StudentAchievement }) {
  const percentage = Math.min(100, Math.round(item.currentValue / item.requirement.value * 100));
  return <article className={`rounded-2xl border p-5 shadow-sm ${item.isUnlocked ? "border-amber-200 bg-gradient-to-br from-amber-50 to-white" : "border-slate-200 bg-white"}`}>
    <div className="flex items-start justify-between gap-3"><div className={`grid h-11 w-11 place-items-center rounded-xl ${item.isUnlocked ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"}`}><Award size={21}/></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${item.isUnlocked ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{item.isUnlocked ? "Unlocked" : item.category}</span></div>
    <h3 className="mt-4 font-bold text-slate-900">{item.name}</h3><p className="mt-1 min-h-10 text-sm leading-5 text-slate-600">{item.description}</p>
    {!item.isUnlocked && <><div className="mt-4 flex justify-between text-xs text-slate-500"><span>{item.currentValue} / {item.requirement.value}</span><span>{percentage}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${percentage}%` }}/></div></>}
    {(item.xpReward > 0 || item.pointsReward > 0) && <p className="mt-4 text-xs font-semibold text-indigo-700">{item.xpReward} XP · {item.pointsReward} points reward</p>}
    {item.unlockedAt && <p className="mt-3 text-xs text-slate-400">Unlocked {new Date(item.unlockedAt).toLocaleDateString()}</p>}
  </article>;
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{text}</div>;
}
