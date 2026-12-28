import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock3, LoaderCircle, Play, Square } from "lucide-react";
import { completeStudySession, getStudySessions, startStudySession, startTaskStudySession } from "../services/studyPlanner.service";
import type { StudyPlan, StudySession, StudyTask } from "../services/studyPlanner.types";

interface StudySessionTrackerProps {
  plans: StudyPlan[];
  activeSession: StudySession | null;
  onActiveSessionChange: (session: StudySession | null) => void;
  onSessionCompleted: () => void;
}

const durationLabel = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
const relationName = (value: string | { title: string } | null) => typeof value === "string" ? "" : value?.title || "";
const requestMessage = (reason: unknown) => {
  const requestError = reason as { response?: { data?: { message?: string } } };
  return requestError.response?.data?.message || "The study session could not be updated.";
};

export default function StudySessionTracker({ plans, activeSession, onActiveSessionChange, onSessionCompleted }: StudySessionTrackerProps) {
  const [selectedPlan, setSelectedPlan] = useState("");
  const [now, setNow] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const request = window.setTimeout(() => {
      void getStudySessions({ status: "in_progress", limit: 1 }).then((result) => {
        onActiveSessionChange(result.sessions[0] || null);
      }).catch((reason: unknown) => setError(requestMessage(reason))).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(request);
  }, [onActiveSessionChange]);

  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { window.clearTimeout(firstTick); window.clearInterval(interval); };
  }, []);

  const begin = async (task?: StudyTask) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const session = task
        ? await startTaskStudySession(task, plans)
        : await startStudySession({ planId: selectedPlan || undefined, courseId: selectedCourseId(plans, selectedPlan) }).then((started) => {
          const plan = plans.find((item) => item._id === selectedPlan);
          return plan ? { ...started, plan: { _id: plan._id, title: plan.title, timeZone: plan.timeZone }, course: plan.course } : started;
        });
      onActiveSessionChange(session);
      setNotice(task ? `Session started for “${task.title}”.` : "Study session started.");
    } catch (reason) { setError(requestMessage(reason)); }
    finally { setBusy(false); }
  };

  const finish = async () => {
    if (!activeSession) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const completed = await completeStudySession(activeSession._id);
      onActiveSessionChange(null);
      const minutes = Math.floor((completed.durationSeconds || 0) / 60);
      setNotice(minutes > 0 ? `Session recorded: ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` : "Session completed; its recorded duration was under one minute.");
      onSessionCompleted();
    } catch (reason) {
      setError(requestMessage(reason));
      try {
        const active = await getStudySessions({ status: "in_progress", limit: 1 });
        if (active.sessions.length === 0) onActiveSessionChange(null);
      } catch { /* Keep the current session visible when its status cannot be checked. */ }
    }
    finally { setBusy(false); }
  };

  const elapsed = activeSession && now ? Math.max(0, Math.floor((now - new Date(activeSession.startedAt).getTime()) / 1000)) : 0;
  const activePlans = plans.filter((plan) => plan.status === "active");

  return <section aria-labelledby="study-session-heading" className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-indigo-700"><Clock3 size={16}/>Actual study time</p><h2 id="study-session-heading" className="mt-1 text-xl font-bold text-slate-900">Study session</h2><p className="mt-1 max-w-2xl text-sm text-slate-600">Recorded duration comes from server start and completion timestamps, not the browser timer.</p></div>{activeSession && <div className="rounded-xl border border-indigo-100 bg-white px-4 py-3 text-center"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Elapsed</span><span className="mt-1 block font-mono text-2xl font-bold tabular-nums text-indigo-700">{durationLabel(elapsed)}</span></div>}</div>
    {loading && <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin"/>Checking for an active session…</p>}
    {!loading && !activeSession && <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="w-full sm:max-w-sm"><label htmlFor="study-session-plan" className="mb-1.5 block text-xs font-semibold text-slate-700">Plan <span className="font-normal text-slate-400">(optional)</span></label><select id="study-session-plan" value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">Independent session</option>{activePlans.map((plan) => <option key={plan._id} value={plan._id}>{plan.title}</option>)}</select></div><button type="button" onClick={() => void begin()} disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Play size={16}/>}Start session</button></div>}
    {activeSession && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-white p-4"><div><p className="text-sm font-semibold text-slate-900">Session in progress</p><p className="mt-1 text-xs text-slate-500">{relationName(activeSession.task)}{relationName(activeSession.plan) ? `${relationName(activeSession.task) ? " · " : ""}${relationName(activeSession.plan)}` : ""}{relationName(activeSession.course) ? ` · ${relationName(activeSession.course)}` : ""}</p><p className="mt-1 text-xs text-slate-500">Started {new Date(activeSession.startedAt).toLocaleString()}</p></div><button type="button" onClick={() => void finish()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Square size={15}/>}Complete session</button></div>}
    {notice && <p role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={16}/>{notice}</p>}
    {error && <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><AlertCircle size={16}/>{error}</p>}
  </section>;
}

function selectedCourseId(plans: StudyPlan[], planId: string) {
  const plan = plans.find((item) => item._id === planId);
  if (!plan?.course) return undefined;
  return typeof plan.course === "string" ? plan.course : plan.course._id;
}
