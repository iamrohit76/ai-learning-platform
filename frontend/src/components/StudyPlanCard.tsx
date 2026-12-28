import { useState } from "react";
import { Archive, Check, ChevronDown, Edit3, LoaderCircle, Pause, Play } from "lucide-react";
import { updateStudyPlan } from "../services/studyPlanner.service";
import type { StudyPlan, StudyPlanStatus, StudySession } from "../services/studyPlanner.types";
import StudyPlanForm from "./StudyPlanForm";
import StudyTaskList from "./StudyTaskList";

interface StudyPlanCardProps { plan: StudyPlan; plans: StudyPlan[]; sessionActive: boolean; onSessionStarted: (session: StudySession) => void; onChanged: () => void; }
const dateInZone = (value: string, zone: string) => new Intl.DateTimeFormat(undefined, { timeZone: zone, dateStyle: "medium" }).format(new Date(value));

export default function StudyPlanCard({ plan, plans, sessionActive, onSessionStarted, onChanged }: StudyPlanCardProps) {
  const [editing, setEditing] = useState(false);
  const [showTasks, setShowTasks] = useState(false);
  const [busyStatus, setBusyStatus] = useState<StudyPlanStatus | null>(null);
  const [error, setError] = useState("");
  const course = typeof plan.course === "string" ? "Course" : plan.course?.title;

  const changeStatus = async (status: StudyPlanStatus) => {
    setBusyStatus(status);
    setError("");
    try { await updateStudyPlan(plan._id, { status }); onChanged(); }
    catch (reason) {
      const requestError = reason as { response?: { data?: { message?: string } } };
      setError(requestError.response?.data?.message || "The plan status could not be changed.");
    } finally { setBusyStatus(null); }
  };

  if (editing) return <StudyPlanForm plan={plan} onSaved={() => { setEditing(false); onChanged(); }} onCancel={() => setEditing(false)}/>;

  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words font-bold text-slate-900">{plan.title}</h2>{course && <p className="mt-1 text-sm text-slate-500">{course}</p>}</div><span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${plan.status === "active" ? "bg-emerald-50 text-emerald-700" : plan.status === "completed" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{plan.status}</span></div>
    {plan.description && <p className="mt-3 text-sm leading-6 text-slate-600">{plan.description}</p>}
    <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm"><p className="text-slate-600">Daily goal<strong className="mt-1 block text-slate-900">{plan.dailyGoalMinutes} min</strong></p><p className="text-slate-600">Weekly goal<strong className="mt-1 block text-slate-900">{plan.weeklyGoalMinutes} min</strong></p></div>
    <p className="mt-3 text-xs text-slate-500">{dateInZone(plan.startDate, plan.timeZone)} – {dateInZone(plan.targetDate, plan.timeZone)}</p>
    {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{error}</p>}
    {plan.status !== "archived" && <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
      <button type="button" onClick={() => setEditing(true)} disabled={busyStatus !== null} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><Edit3 size={14}/>Edit</button>
      {plan.status === "active" && <><StatusButton label="Pause" icon={Pause} loading={busyStatus === "paused"} disabled={busyStatus !== null} onClick={() => void changeStatus("paused")}/><StatusButton label="Complete" icon={Check} loading={busyStatus === "completed"} disabled={busyStatus !== null} onClick={() => void changeStatus("completed")}/></>}
      {plan.status === "paused" && <StatusButton label="Resume" icon={Play} loading={busyStatus === "active"} disabled={busyStatus !== null} onClick={() => void changeStatus("active")}/>}
      <StatusButton label="Archive" icon={Archive} loading={busyStatus === "archived"} disabled={busyStatus !== null} onClick={() => void changeStatus("archived")}/>
    </div>}
    <button type="button" aria-expanded={showTasks} onClick={() => setShowTasks((value) => !value)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"><ChevronDown size={14} className={`transition-transform ${showTasks ? "rotate-180" : ""}`}/>{showTasks ? "Hide tasks" : "Manage tasks"}</button>
    {showTasks && <StudyTaskList plan={plan} plans={plans} sessionActive={sessionActive} onSessionStarted={onSessionStarted} onActivityChanged={onChanged}/>}
  </article>;
}

function StatusButton({ label, icon: Icon, loading, disabled, onClick }: { label: string; icon: typeof Pause; loading: boolean; disabled: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{loading ? <LoaderCircle size={14} className="animate-spin"/> : <Icon size={14}/>} {label}</button>;
}
