import { Clock3, Target, TrendingUp } from "lucide-react";
import type { PlanGoalAnalytics, StudyPlan, StudyPlannerAnalytics } from "../services/studyPlanner.types";

interface StudyGoalsProps { analytics: StudyPlannerAnalytics | null; plans: StudyPlan[]; }
const formatDuration = (minutes: number) => minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes} min`;
const percent = (actual: number, goal: number) => goal > 0 ? Math.min(100, Math.round((actual / goal) * 100)) : 0;

export default function StudyGoals({ analytics, plans }: StudyGoalsProps) {
  if (!analytics) return <section aria-label="Study goals" className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-900">Study goals</h2><p className="mt-2 text-sm text-slate-500">Recorded goal progress is unavailable right now.</p></section>;
  const activePlans = plans.filter((plan) => plan.status === "active");
  return <section aria-labelledby="study-goals-heading" className="space-y-4">
    <div><p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Target size={16}/>Consistency from completed sessions</p><h2 id="study-goals-heading" className="mt-1 text-xl font-bold text-slate-900">Daily and weekly goals</h2><p className="mt-1 text-sm text-slate-500">Only completed sessions contribute to recorded minutes. Planned task time is not counted.</p></div>
    {!activePlans.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">Activate a study plan to see daily and weekly goal progress.</div> : <div className="grid gap-4 lg:grid-cols-2">{activePlans.map((plan) => {
      const goal = analytics.planGoals.find((item) => item.planId === plan._id);
      return <GoalCard key={plan._id} plan={plan} goal={goal}/>;
    })}</div>}
  </section>;
}

function GoalCard({ plan, goal }: { plan: StudyPlan; goal?: PlanGoalAnalytics }) {
  const today = goal?.todayRecordedMinutes || 0;
  const week = goal?.weekRecordedMinutes || 0;
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{plan.title}</h3><p className="mt-1 text-xs text-slate-500">Completed session time</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><TrendingUp size={19}/></span></div>
    <GoalProgress label="Today" actual={today} target={plan.dailyGoalMinutes}/>
    <GoalProgress label="This week" actual={week} target={plan.weeklyGoalMinutes}/>
  </article>;
}

function GoalProgress({ label, actual, target }: { label: string; actual: number; target: number }) {
  const value = percent(actual, target);
  return <div className="mt-5"><div className="flex items-center justify-between gap-2 text-sm"><span className="flex items-center gap-1.5 font-medium text-slate-700"><Clock3 size={14} className="text-slate-400"/>{label}</span><span className="font-semibold text-slate-900">{formatDuration(actual)} <span className="font-normal text-slate-500">/ {formatDuration(target)}</span></span></div><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${value}%` }}/></div><p className="mt-1 text-right text-xs text-slate-500">{value}% of goal{actual < target ? ` · ${formatDuration(target - actual)} remaining` : " · goal reached"}</p></div>;
}
