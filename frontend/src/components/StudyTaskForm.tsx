import { useEffect, useState } from "react";
import { LoaderCircle, Save, X } from "lucide-react";
import { getMyEnrollments, type Enrollment } from "../services/enrollment.service";
import { getLessonsByModule } from "../services/lesson.service";
import { getModulesByCourse } from "../services/module.service";
import { createStudyTask, updateStudyTask } from "../services/studyPlanner.service";
import type { StudyPlan, StudyPriority, StudyTask, UpdateStudyTaskInput } from "../services/studyPlanner.types";

interface StudyTaskFormProps { plan: StudyPlan; task?: StudyTask; onSaved: () => void; onCancel: () => void; }
const asLocalInput = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
const relationId = (value: string | { _id: string } | null | undefined) => typeof value === "string" ? value : value?._id || "";
const requestMessage = (reason: unknown) => {
  const requestError = reason as { response?: { data?: { message?: string } } };
  return requestError.response?.data?.message || "The task could not be saved. Please try again.";
};

export default function StudyTaskForm({ plan, task, onSaved, onCancel }: StudyTaskFormProps) {
  const planCourseId = relationId(plan.course);
  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [courseId, setCourseId] = useState(relationId(task?.course) || planCourseId);
  const [lessonId, setLessonId] = useState(relationId(task?.lesson));
  const [scheduledAt, setScheduledAt] = useState(task ? asLocalInput(new Date(task.scheduledAt)) : "");
  const [duration, setDuration] = useState(String(task?.estimatedDurationMinutes || 30));
  const [priority, setPriority] = useState<StudyPriority>(task?.priority || "medium");
  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [lessons, setLessons] = useState<Array<{ _id: string; title: string; moduleOrder: number; lessonOrder: number }>>([]);
  const [coursesLoading, setCoursesLoading] = useState(!planCourseId);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (task) return;
    const request = window.setTimeout(() => setScheduledAt(asLocalInput(new Date(Date.now() + 60 * 60 * 1000))), 0);
    return () => window.clearTimeout(request);
  }, [task]);

  useEffect(() => {
    if (planCourseId) return;
    let active = true;
    const request = window.setTimeout(() => {
      void getMyEnrollments().then((items) => {
        if (active) setCourses(items.filter((item) => item.status !== "cancelled" && item.course?.status === "published"));
      }).catch(() => { if (active) setError("Enrolled courses could not be loaded. You can still schedule a personal task."); })
        .finally(() => { if (active) setCoursesLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(request); };
  }, [planCourseId]);

  useEffect(() => {
    if (!courseId) {
      const reset = window.setTimeout(() => { setLessons([]); setLessonId(""); setLessonsLoading(false); }, 0);
      return () => window.clearTimeout(reset);
    }
    let active = true;
    const request = window.setTimeout(() => {
      setLessonsLoading(true);
      void getModulesByCourse(courseId).then(async (modules) => {
        const published = modules.filter((module) => module.isPublished).sort((a, b) => a.order - b.order);
        const grouped = await Promise.all(published.map(async (module) => ({
          module,
          lessons: (await getLessonsByModule(module._id)).filter((lesson) => lesson.isPublished).sort((a, b) => a.order - b.order),
        })));
        if (active) setLessons(grouped.flatMap(({ module, lessons: moduleLessons }) => moduleLessons.map((lesson) => ({ _id: lesson._id, title: lesson.title, moduleOrder: module.order, lessonOrder: lesson.order }))));
      }).catch(() => { if (active) setError("Published course lessons could not be loaded. You can create the task without linking a lesson."); })
        .finally(() => { if (active) setLessonsLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(request); };
  }, [courseId]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const minutes = Number(duration);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) { setError("Estimated duration must be a whole number from 1 to 1,440 minutes."); return; }
    const date = new Date(scheduledAt);
    if (!scheduledAt || Number.isNaN(date.getTime())) { setError("Choose a valid scheduled date and time."); return; }
    setSaving(true);
    try {
      const values = { title: title.trim(), description: description.trim(), courseId: courseId || null, lessonId: lessonId || null, scheduledAt: date.toISOString(), estimatedDurationMinutes: minutes, priority };
      if (task) {
        const input: UpdateStudyTaskInput = values;
        await updateStudyTask(task._id, input);
      } else {
        const { courseId: selectedCourseId, ...input } = values;
        await createStudyTask(plan._id, { ...input, ...(selectedCourseId ? { courseId: selectedCourseId } : {}) });
      }
      onSaved();
    } catch (reason) { setError(requestMessage(reason)); }
    finally { setSaving(false); }
  };

  return <form onSubmit={submit} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
    <div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{task ? "Edit task" : "Add a study task"}</h3><p className="mt-1 text-xs text-slate-500">Estimated duration is for scheduling; only completed sessions count as study time.</p></div><button type="button" onClick={onCancel} aria-label="Cancel task form" className="rounded-lg p-2 text-slate-500 hover:bg-white"><X size={17}/></button></div>
    {error && <p role="alert" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-title">Task title</label><input id="study-task-title" required minLength={2} maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" placeholder="Review lesson notes"/></div>
      <div className="sm:col-span-2"><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-description">Description</label><textarea id="study-task-description" maxLength={2000} rows={2} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"/></div>
      {!planCourseId && <div className="sm:col-span-2"><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-course">Course <span className="font-normal text-slate-400">(optional)</span></label><select id="study-task-course" value={courseId} onChange={(event) => { setCourseId(event.target.value); setLessonId(""); }} disabled={coursesLoading} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">No course</option>{courses.map((item) => <option key={item.course._id} value={item.course._id}>{item.course.title}</option>)}</select></div>}
      {courseId && <div className="sm:col-span-2"><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-lesson">Lesson <span className="font-normal text-slate-400">(optional)</span></label><select id="study-task-lesson" value={lessonId} onChange={(event) => setLessonId(event.target.value)} disabled={lessonsLoading} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">No lesson</option>{lessons.map((lesson) => <option key={lesson._id} value={lesson._id}>Module {lesson.moduleOrder}, lesson {lesson.lessonOrder}: {lesson.title}</option>)}</select></div>}
      <div><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-schedule">Scheduled for</label><input id="study-task-schedule" required type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"/></div>
      <div><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-duration">Estimated minutes</label><input id="study-task-duration" required type="number" min={1} max={1440} step={1} value={duration} onChange={(event) => setDuration(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"/></div>
      <div><label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor="study-task-priority">Priority</label><select id="study-task-priority" value={priority} onChange={(event) => setPriority(event.target.value as StudyPriority)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
    </div>
    <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">Cancel</button><button type="submit" disabled={saving || lessonsLoading} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{saving ? <LoaderCircle size={14} className="animate-spin"/> : <Save size={14}/>}Save task</button></div>
  </form>;
}
