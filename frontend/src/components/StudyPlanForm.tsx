import { useEffect, useState } from "react";
import { LoaderCircle, Save, X } from "lucide-react";
import { getMyEnrollments, type Enrollment } from "../services/enrollment.service";
import { createStudyPlan, updateStudyPlan } from "../services/studyPlanner.service";
import type { CreateStudyPlanInput, StudyPlan, UpdateStudyPlanInput } from "../services/studyPlanner.types";

interface StudyPlanFormProps {
  plan?: StudyPlan;
  onSaved: () => void;
  onCancel?: () => void;
}

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const dateInZone = (value: string, zone: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
  return parts;
};
const dateStartInstant = (value: string, zone: string) => {
  const [year, month, day] = value.split("-").map(Number);
  const desired = Date.UTC(year, month - 1, day);
  let candidate = desired;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date(candidate));
    const values = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
    const represented = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
    candidate += desired - represented;
  }
  return new Date(candidate).toISOString();
};
const errorMessage = (reason: unknown) => {
  const requestError = reason as { response?: { data?: { message?: string } } };
  return requestError.response?.data?.message || "The study plan could not be saved. Please try again.";
};

export default function StudyPlanForm({ plan, onSaved, onCancel }: StudyPlanFormProps) {
  const [title, setTitle] = useState(plan?.title || "");
  const [description, setDescription] = useState(plan?.description || "");
  const [courseId, setCourseId] = useState(typeof plan?.course === "string" ? plan.course : plan?.course?._id || "");
  const [startDate, setStartDate] = useState(plan ? dateInZone(plan.startDate, plan.timeZone) : "");
  const [targetDate, setTargetDate] = useState(plan ? dateInZone(plan.targetDate, plan.timeZone) : "");
  const [dailyGoal, setDailyGoal] = useState(String(plan?.dailyGoalMinutes || 60));
  const [weeklyGoal, setWeeklyGoal] = useState(String(plan?.weeklyGoalMinutes || 300));
  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const request = window.setTimeout(() => {
      void getMyEnrollments().then((items) => {
        if (active) setCourses(items.filter((item) => item.status !== "cancelled" && item.course?.status === "published"));
      }).catch(() => {
        if (active) setError("Your enrolled courses could not be loaded. You can still create a personal plan without a course.");
      }).finally(() => { if (active) setCoursesLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(request); };
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!startDate || !targetDate || targetDate < startDate) {
      setError("Choose a target date on or after the start date.");
      return;
    }
    const daily = Number(dailyGoal);
    const weekly = Number(weeklyGoal);
    if (!Number.isInteger(daily) || daily < 1 || daily > 1440 || !Number.isInteger(weekly) || weekly < 1 || weekly > 10080) {
      setError("Daily and weekly goals must be valid whole minutes within the allowed limits.");
      return;
    }
    setSaving(true);
    try {
      if (plan) {
        const input: UpdateStudyPlanInput = {
          title: title.trim(), description: description.trim(), courseId: courseId || null,
          startDate: dateStartInstant(startDate, plan.timeZone), targetDate: dateStartInstant(targetDate, plan.timeZone),
          dailyGoalMinutes: daily, weeklyGoalMinutes: weekly,
        };
        await updateStudyPlan(plan._id, input);
      } else {
        const input: CreateStudyPlanInput = {
          title: title.trim(), description: description.trim(), courseId: courseId || null,
          startDate: dateStartInstant(startDate, timeZone), targetDate: dateStartInstant(targetDate, timeZone),
          dailyGoalMinutes: daily, weeklyGoalMinutes: weekly, timeZone,
        };
        await createStudyPlan(input);
      }
      onSaved();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  };

  return <form onSubmit={submit} className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">{plan ? "Edit study plan" : "Create a study plan"}</h2><p className="mt-1 text-sm text-slate-500">Set a realistic schedule and goals for your learning.</p></div>{onCancel && <button type="button" onClick={onCancel} aria-label="Cancel editing" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18}/></button>}</div>
    {error && <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label htmlFor="study-plan-title" className="mb-1.5 block text-sm font-semibold text-slate-700">Plan title</label><input id="study-plan-title" required minLength={2} maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="e.g. Prepare for the data structures exam"/></div>
      <div className="sm:col-span-2"><label htmlFor="study-plan-description" className="mb-1.5 block text-sm font-semibold text-slate-700">Description <span className="font-normal text-slate-400">(optional)</span></label><textarea id="study-plan-description" maxLength={2000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" placeholder="What would you like to accomplish?"/></div>
      <div className="sm:col-span-2"><label htmlFor="study-plan-course" className="mb-1.5 block text-sm font-semibold text-slate-700">Related course</label><select id="study-plan-course" value={courseId} onChange={(event) => setCourseId(event.target.value)} disabled={coursesLoading} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-indigo-400 disabled:bg-slate-50"><option value="">Personal plan (no course)</option>{plan?.course && !courses.some((item) => item.course._id === (typeof plan.course === "string" ? plan.course : plan.course?._id)) && <option value={typeof plan.course === "string" ? plan.course : plan.course._id}>{typeof plan.course === "string" ? "Current course" : plan.course.title}</option>}{courses.map((item) => <option key={item.course._id} value={item.course._id}>{item.course.title}</option>)}</select></div>
      <div><label htmlFor="study-plan-start" className="mb-1.5 block text-sm font-semibold text-slate-700">Start date</label><input id="study-plan-start" required type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm"/></div>
      <div><label htmlFor="study-plan-target" className="mb-1.5 block text-sm font-semibold text-slate-700">Target date</label><input id="study-plan-target" required type="date" min={startDate || undefined} value={targetDate} onChange={(event) => setTargetDate(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm"/></div>
      <div><label htmlFor="study-plan-daily" className="mb-1.5 block text-sm font-semibold text-slate-700">Daily goal (minutes)</label><input id="study-plan-daily" required type="number" min={1} max={1440} step={1} value={dailyGoal} onChange={(event) => setDailyGoal(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm"/></div>
      <div><label htmlFor="study-plan-weekly" className="mb-1.5 block text-sm font-semibold text-slate-700">Weekly goal (minutes)</label><input id="study-plan-weekly" required type="number" min={1} max={10080} step={1} value={weeklyGoal} onChange={(event) => setWeeklyGoal(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm"/></div>
    </div>
    <p className="mt-3 text-xs text-slate-500">Dates use your device time zone: {plan?.timeZone || timeZone}.</p>
    <div className="mt-5 flex justify-end gap-2">{onCancel && <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>}<button type="submit" disabled={saving || coursesLoading} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{saving ? <LoaderCircle size={16} className="animate-spin"/> : <Save size={16}/>} {saving ? "Saving…" : plan ? "Save changes" : "Create plan"}</button></div>
  </form>;
}
