import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Circle, Clock3, LoaderCircle, Pencil, Play, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { deleteStudyTask, getStudyTasks, startTaskStudySession, updateStudyTask } from "../services/studyPlanner.service";
import type { StudyPlan, StudySession, StudyTask, StudyTaskStatus } from "../services/studyPlanner.types";
import StudyTaskForm from "./StudyTaskForm";

interface StudyTaskListProps { plan: StudyPlan; plans: StudyPlan[]; sessionActive: boolean; onSessionStarted: (session: StudySession) => void; onActivityChanged: () => void; }
type Filter = "all" | "pending" | "completed" | "overdue";
const statusLabel: Record<StudyTaskStatus, string> = { pending: "Pending", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled" };
const requestMessage = (reason: unknown) => {
  const requestError = reason as { response?: { data?: { message?: string } } };
  return requestError.response?.data?.message || "The task action could not be completed.";
};

export default function StudyTaskList({ plan, plans, sessionActive, onSessionStarted, onActivityChanged }: StudyTaskListProps) {
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<StudyTask | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => { window.clearTimeout(firstTick); window.clearInterval(interval); };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setTasks((await getStudyTasks({ planId: plan._id, limit: 100 })).tasks); }
    catch (reason) { setError(requestMessage(reason)); }
    finally { setLoading(false); }
  }, [plan._id]);

  useEffect(() => {
    const request = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(request);
  }, [load, reloadKey]);

  const filtered = useMemo(() => tasks.filter((task) => {
    if (filter === "pending") return task.status === "pending" || task.status === "in_progress";
    if (filter === "completed") return task.status === "completed";
    if (filter === "overdue") return task.status === "pending" && new Date(task.scheduledAt).getTime() < now;
    return true;
  }), [filter, now, tasks]);

  const setTaskStatus = async (task: StudyTask, status: StudyTaskStatus) => {
    setBusyId(task._id);
    setActionError("");
    try { await updateStudyTask(task._id, { status }); setReloadKey((key) => key + 1); onActivityChanged(); }
    catch (reason) { setActionError(requestMessage(reason)); }
    finally { setBusyId(null); }
  };

  const beginSession = async (task: StudyTask) => {
    setBusyId(task._id);
    setActionError("");
    try { onSessionStarted(await startTaskStudySession(task, plans)); }
    catch (reason) { setActionError(requestMessage(reason)); }
    finally { setBusyId(null); }
  };

  const removeTask = async (task: StudyTask) => {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return;
    setBusyId(task._id);
    setActionError("");
    try { await deleteStudyTask(task._id); setReloadKey((key) => key + 1); onActivityChanged(); }
    catch (reason) { setActionError(requestMessage(reason)); }
    finally { setBusyId(null); }
  };

  const refresh = () => setReloadKey((key) => key + 1);
  const visible = !loading && !error;
  const tabs: Array<{ value: Filter; label: string }> = [
    { value: "all", label: `All (${tasks.length})` },
    { value: "pending", label: `Pending (${tasks.filter((task) => ["pending", "in_progress"].includes(task.status)).length})` },
    { value: "completed", label: `Completed (${tasks.filter((task) => task.status === "completed").length})` },
    { value: "overdue", label: `Overdue (${tasks.filter((task) => task.status === "pending" && new Date(task.scheduledAt).getTime() < now).length})` },
  ];

  return <section className="mt-4 border-t border-slate-100 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-slate-900">Study tasks</h3><p className="mt-0.5 text-xs text-slate-500">Estimated time is not counted as completed study time.</p></div><button type="button" onClick={() => { setCreating(true); setEditing(null); }} disabled={creating || Boolean(editing)} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Plus size={14}/>Add task</button></div>
    {(creating || editing) && <div className="mt-4"><StudyTaskForm key={editing?._id || "new-task"} plan={plan} task={editing || undefined} onCancel={() => { setCreating(false); setEditing(null); }} onSaved={() => { setCreating(false); setEditing(null); refresh(); onActivityChanged(); }}/></div>}
    {actionError && <p role="alert" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{actionError}</p>}
    {loading && <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin text-indigo-600"/>Loading tasks…</div>}
    {error && <div role="alert" className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"><span>{error}</span><button type="button" onClick={refresh} aria-label="Retry loading tasks" className="rounded-md bg-white p-2"><RefreshCw size={14}/></button></div>}
      {visible && <>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter study tasks">{tabs.map((tab) => <button key={tab.value} type="button" onClick={() => setFilter(tab.value)} aria-pressed={filter === tab.value} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === tab.value ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{tab.label}</button>)}</div>
      {filtered.length === 0 ? <div className="mt-3 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center"><Circle size={20} className="mx-auto text-slate-400"/><p className="mt-2 text-sm font-semibold text-slate-800">{tasks.length === 0 ? "No tasks scheduled yet" : "No tasks match this filter"}</p><p className="mt-1 text-xs text-slate-500">Add a task to keep your next learning activity on schedule.</p></div> : <div className="mt-3 space-y-2">{filtered.map((task) => <TaskRow key={task._id} task={task} plan={plan} now={now} busy={busyId === task._id} sessionActive={sessionActive} onEdit={() => { setEditing(task); setCreating(false); }} onComplete={() => void setTaskStatus(task, "completed")} onStart={() => void beginSession(task)} onCancel={() => void setTaskStatus(task, "cancelled")} onDelete={() => void removeTask(task)}/>)}</div>}
    </>}
  </section>;
}

function TaskRow({ task, plan, now, busy, sessionActive, onEdit, onComplete, onStart, onCancel, onDelete }: {
  task: StudyTask; plan: StudyPlan; now: number; busy: boolean; sessionActive: boolean; onEdit: () => void; onComplete: () => void;
  onStart: () => void; onCancel: () => void; onDelete: () => void;
}) {
  const overdue = task.status === "pending" && now > 0 && new Date(task.scheduledAt).getTime() < now;
  const timeLabel = new Intl.DateTimeFormat(undefined, { timeZone: plan.timeZone, dateStyle: "medium", timeStyle: "short" }).format(new Date(task.scheduledAt));
  const lessonTitle = typeof task.lesson === "string" ? "Linked lesson" : task.lesson?.title;
  return <article className={`rounded-xl border p-3 ${overdue ? "border-amber-200 bg-amber-50/60" : task.status === "completed" ? "border-emerald-100 bg-emerald-50/30" : "border-slate-200 bg-white"}`}>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className={`text-sm font-semibold ${task.status === "completed" ? "text-slate-500 line-through" : "text-slate-900"}`}>{task.title}</h4><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${overdue ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{overdue ? "Overdue" : statusLabel[task.status]}</span><span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-indigo-700">{task.priority}</span></div>
      {task.description && <p className="mt-1 text-xs leading-5 text-slate-600">{task.description}</p>}
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500"><span className="inline-flex items-center gap-1"><Clock3 size={12}/>{timeLabel}</span><span>{task.estimatedDurationMinutes} min planned</span>{lessonTitle && <span>{lessonTitle}</span>}</p></div>
      <div className="flex shrink-0 flex-wrap gap-1.5">{task.status !== "completed" && task.status !== "cancelled" && <><ActionButton label={sessionActive ? "Session active" : "Start session"} busy={busy || sessionActive} onClick={onStart}><Play size={13}/></ActionButton><ActionButton label="Complete" busy={busy} onClick={onComplete}><Check size={13}/></ActionButton><ActionButton label="Edit" busy={busy} onClick={onEdit}><Pencil size={13}/></ActionButton><ActionButton label="Cancel" busy={busy} onClick={onCancel}><X size={13}/></ActionButton></>}<ActionButton label="Delete" busy={busy} onClick={onDelete}><Trash2 size={13}/></ActionButton></div>
    </div>
  </article>;
}

function ActionButton({ label, busy, onClick, children }: { label: string; busy: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={`${label} task ${busy ? "(working)" : ""}`} title={label} disabled={busy} onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50">{busy ? <LoaderCircle size={13} className="animate-spin"/> : children}<span className="sr-only sm:not-sr-only">{label}</span></button>;
}

