import { useCallback, useEffect, useState } from "react";
import { CalendarDays, LoaderCircle, Plus, RefreshCw, Target } from "lucide-react";
import StudyPlanCard from "../components/StudyPlanCard";
import StudyPlanForm from "../components/StudyPlanForm";
import StudyGoals from "../components/StudyGoals";
import StudySessionTracker from "../components/StudySessionTracker";
import { getStudyPlannerAnalytics, getStudyPlans } from "../services/studyPlanner.service";
import type { StudyPlan, StudyPlannerAnalytics, StudySession } from "../services/studyPlanner.types";

export default function StudyPlanner() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [analytics, setAnalytics] = useState<StudyPlannerAnalytics | null>(null);
  const [activeSession, setActiveSession] = useState<StudySession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [planResponse, analyticsResponse] = await Promise.allSettled([getStudyPlans({ limit: 100 }), getStudyPlannerAnalytics()]);
      if (planResponse.status === "rejected") throw planResponse.reason;
      setPlans(planResponse.value.plans);
      setAnalytics(analyticsResponse.status === "fulfilled" ? analyticsResponse.value : null);
    } catch (reason) {
      const requestError = reason as { response?: { data?: { message?: string } } };
      setError(requestError.response?.data?.message || "Study plans could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const request = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(request);
  }, [load, reloadKey]);

  return <main className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
      <p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><CalendarDays size={16}/>Personal learning</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Study Planner</h1>
      <p className="mt-2 text-slate-600">Build a steady routine with study plans, goals, and scheduled tasks.</p>
      </div>
      {!creating && <button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"><Plus size={17}/>Create plan</button>}
    </header>

    {creating && <StudyPlanForm onCancel={() => setCreating(false)} onSaved={() => { setCreating(false); setReloadKey((key) => key + 1); }}/ >}

    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><span>{error}</span><button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 font-semibold"><RefreshCw size={15}/>Retry</button></div>}
    {loading && <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin text-indigo-600"/>Loading your study plans…</div>}

    {!loading && <StudySessionTracker plans={plans} activeSession={activeSession} onActiveSessionChange={setActiveSession} onSessionCompleted={() => setReloadKey((key) => key + 1)}/>}
    {!loading && <StudyGoals plans={plans} analytics={analytics}/>}

    {!loading && !error && plans.length === 0 && <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Target size={25}/></span>
      <h2 className="mt-4 text-lg font-bold text-slate-900">Start with a study plan</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">Create a plan to set your course, schedule, and daily and weekly goals.</p>
      <button type="button" onClick={() => setCreating(true)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16}/>Create your first plan</button>
    </section>}

    {!loading && !error && plans.length > 0 && <section aria-label="Study plans" className="grid gap-4 md:grid-cols-2">{plans.map((plan) => <StudyPlanCard key={plan._id} plan={plan} plans={plans} sessionActive={Boolean(activeSession)} onSessionStarted={setActiveSession} onChanged={() => setReloadKey((key) => key + 1)}/>)}</section>}
  </main>;
}
