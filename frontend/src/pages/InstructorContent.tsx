import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ExternalLink,
  FileText,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Video,
} from "lucide-react";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { useAdminToast } from "../components/admin/AdminToast";
import { LessonContent, LessonContentEditor } from "../components/content/LessonContent";
import { getAvailableCourses, type Course } from "../services/course.service";
import {
  createModule,
  deleteModule,
  getModulesByCourse,
  updateModule,
  type CourseModule,
} from "../services/module.service";
import {
  createLesson,
  deleteLesson,
  getLessonsByModule,
  updateLesson,
  type Lesson,
  type LessonInput,
} from "../services/lesson.service";

type DeleteTarget =
  | { type: "module"; item: CourseModule }
  | { type: "lesson"; item: Lesson };

const blankLesson: LessonInput = {
  title: "",
  description: "",
  content: "",
  videoUrl: "",
  duration: 0,
  order: 1,
  isPublished: false,
};

export default function InstructorContent() {
  const toast = useAdminToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [moduleId, setModuleId] = useState("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [moduleDraft, setModuleDraft] = useState({ title: "", description: "" });
  const [editingModuleId, setEditingModuleId] = useState("");
  const [lessonDraft, setLessonDraft] = useState<LessonInput>(blankLesson);
  const [editingLessonId, setEditingLessonId] = useState("");
  const [previewLessonId, setPreviewLessonId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [ordering, setOrdering] = useState("");
  const [error, setError] = useState("");

  const loadModules = useCallback(async () => {
    if (!courseId) {
      setModules([]);
      setModuleId("");
      return;
    }
    setLoadingModules(true);
    setError("");
    try {
      const result = await getModulesByCourse(courseId);
      setModules(result);
      setModuleId((current) =>
        result.some((item) => item._id === current) ? current : result[0]?._id || ""
      );
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoadingModules(false);
    }
  }, [courseId]);

  const loadLessons = useCallback(async () => {
    if (!moduleId) {
      setLessons([]);
      return;
    }
    setLoadingLessons(true);
    setError("");
    try {
      setLessons(await getLessonsByModule(moduleId));
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoadingLessons(false);
    }
  }, [moduleId]);

  const refresh = async () => {
    setLoadingCourses(true);
    try {
      const result = await getAvailableCourses(1, 50);
      setCourses(result.data);
      setCourseId((current) =>
        result.data.some((course) => course._id === current)
          ? current
          : result.data[0]?._id || ""
      );
      const nextCourseId = result.data.some((course) => course._id === courseId)
        ? courseId
        : result.data[0]?._id || "";
      if (nextCourseId === courseId) await loadModules();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    let active = true;
    getAvailableCourses(1, 50)
      .then((result) => {
        if (!active) return;
        setCourses(result.data);
        setCourseId((current) =>
          result.data.some((course) => course._id === current)
            ? current
            : result.data[0]?._id || ""
        );
      })
      .catch((reason: unknown) => {
        if (active) setError(getErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoadingCourses(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadModules(), 0);
    return () => window.clearTimeout(timer);
  }, [loadModules]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadLessons(), 0);
    return () => window.clearTimeout(timer);
  }, [loadLessons]);

  const resetModuleForm = () => {
    setEditingModuleId("");
    setModuleDraft({ title: "", description: "" });
  };

  const saveModule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!courseId) return;
    setSaving(true);
    setError("");
    try {
      if (editingModuleId) {
        await updateModule(editingModuleId, moduleDraft);
        toast.success("Module updated.");
      } else {
        const nextOrder = modules.reduce((highest, item) => Math.max(highest, item.order), 0) + 1;
        const created = await createModule(courseId, {
          ...moduleDraft,
          order: nextOrder,
        });
        setModuleId(created._id);
        toast.success("Module created as a draft.");
      }
      resetModuleForm();
      await loadModules();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setSaving(false);
    }
  };

  const saveLesson = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!moduleId) return;
    const normalizedDraft = {
      ...lessonDraft,
      title: lessonDraft.title.trim(),
      description: lessonDraft.description.trim(),
      content: lessonDraft.content.trim(),
      videoUrl: lessonDraft.videoUrl.trim(),
    };
    if (!normalizedDraft.content && !normalizedDraft.videoUrl) {
      setError("Add written lesson content or a video URL before saving.");
      return;
    }
    if (normalizedDraft.videoUrl && !/^https?:\/\//i.test(normalizedDraft.videoUrl)) {
      setError("Video URL must begin with http:// or https://.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (editingLessonId) {
        await updateLesson(editingLessonId, normalizedDraft);
        toast.success("Lesson updated.");
      } else {
        const nextOrder = lessons.reduce((highest, item) => Math.max(highest, item.order), 0) + 1;
        await createLesson(moduleId, { ...normalizedDraft, order: nextOrder });
        toast.success("Lesson created as a draft.");
      }
      setLessonDraft(blankLesson);
      setEditingLessonId("");
      await loadLessons();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setSaving(false);
    }
  };

  const editModule = (item: CourseModule) => {
    setModuleId(item._id);
    setEditingModuleId(item._id);
    setModuleDraft({ title: item.title, description: item.description || "" });
  };

  const editLesson = (item: Lesson) => {
    setEditingLessonId(item._id);
    setLessonDraft({
      title: item.title,
      description: item.description || "",
      content: item.content || "",
      videoUrl: item.videoUrl || "",
      duration: item.duration || 0,
      order: item.order,
      isPublished: item.isPublished,
    });
  };

  const reorderModule = async (item: CourseModule, offset: number) => {
    const index = modules.findIndex((module) => module._id === item._id);
    const nextIndex = index + offset;
    if (index < 0 || nextIndex < 0 || nextIndex >= modules.length) return;
    setOrdering(`module-${item._id}`);
    setError("");
    try {
      await updateModule(item._id, { order: nextIndex + 1 });
      await loadModules();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setOrdering("");
    }
  };

  const reorderLesson = async (item: Lesson, offset: number) => {
    const index = lessons.findIndex((lesson) => lesson._id === item._id);
    const nextIndex = index + offset;
    if (index < 0 || nextIndex < 0 || nextIndex >= lessons.length) return;
    setOrdering(`lesson-${item._id}`);
    setError("");
    try {
      await updateLesson(item._id, { order: nextIndex + 1 });
      await loadLessons();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setOrdering("");
    }
  };

  const toggleModulePublished = async (item: CourseModule) => {
    setError("");
    try {
      await updateModule(item._id, { isPublished: !item.isPublished });
      await loadModules();
      toast.success(item.isPublished ? "Module unpublished." : "Module published.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    }
  };

  const toggleLessonPublished = async (item: Lesson) => {
    setError("");
    try {
      const nextPublished = !item.isPublished;
      await updateLesson(item._id, nextPublished
        ? {
            isPublished: true,
            content: item.content?.trim() || "",
            videoUrl: item.videoUrl?.trim() || "",
          }
        : { isPublished: false });
      await loadLessons();
      toast.success(item.isPublished ? "Lesson unpublished." : "Lesson published.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    }
  };

  const updateLessonDraft = (patch: Partial<LessonInput>) => {
    setLessonDraft((current) => ({ ...current, ...patch }));
    if (error) setError("");
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "module") {
        await deleteModule(deleteTarget.item._id);
        toast.success("Module deleted.");
      } else {
        await deleteLesson(deleteTarget.item._id);
        toast.success("Lesson deleted.");
      }
      setDeleteTarget(null);
      if (deleteTarget.type === "module") {
        resetModuleForm();
        await loadModules();
      } else {
        if (editingLessonId === deleteTarget.item._id) {
          setEditingLessonId("");
          setLessonDraft(blankLesson);
        }
        await loadLessons();
      }
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setDeleting(false);
    }
  };

  const selectedCourse = courses.find((course) => course._id === courseId);
  const selectedModule = modules.find((module) => module._id === moduleId);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Instructor Studio</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Curriculum builder</h1>
          <p className="mt-1 text-sm text-slate-600">Build, order, preview, and publish your course modules and lessons.</p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loadingCourses || loadingModules || loadingLessons}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loadingCourses || loadingModules || loadingLessons ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />{error}
        </div>
      )}

      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <label htmlFor="content-course" className="min-w-60 flex-1 text-sm font-semibold text-slate-700">
          Course
          {loadingCourses ? (
            <span className="mt-2 flex items-center gap-2 font-normal text-slate-500"><LoaderCircle size={15} className="animate-spin" />Loading courses…</span>
          ) : (
            <select
              id="content-course"
              value={courseId}
              onChange={(event) => {
                setCourseId(event.target.value);
                setModuleId("");
                setLessonDraft(blankLesson);
                setEditingLessonId("");
                resetModuleForm();
              }}
              className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5"
            >
              {courses.length
                ? courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)
                : <option value="">Create a course first</option>}
            </select>
          )}
        </label>
        {selectedCourse && (
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span className="rounded-full bg-slate-100 px-3 py-1 capitalize">{selectedCourse.status}</span>
            <span>{modules.length} modules · {lessons.length} lessons in selected module</span>
            <Link to={`/instructor/courses/${courseId}`} className="font-semibold text-indigo-700 hover:underline">Course details</Link>
          </div>
        )}
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2"><BookOpen className="text-indigo-600" size={20} /><h2 className="font-bold text-slate-900">Course modules</h2></div>
            {loadingModules && <LoaderCircle size={16} className="animate-spin text-slate-400" />}
          </div>

          <form onSubmit={(event) => void saveModule(event)} className="space-y-3 rounded-xl bg-slate-50 p-4">
            <h3 className="text-sm font-semibold text-slate-800">{editingModuleId ? "Edit module" : "Add a module"}</h3>
            <label className="block text-sm font-medium text-slate-700">
              Module title
              <input
                required minLength={3} maxLength={150}
                value={moduleDraft.title}
                onChange={(event) => setModuleDraft({ ...moduleDraft, title: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Description <span className="font-normal text-slate-400">(optional)</span>
              <textarea
                maxLength={1000} rows={2}
                value={moduleDraft.description}
                onChange={(event) => setModuleDraft({ ...moduleDraft, description: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={!courseId || saving} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {saving ? <LoaderCircle size={15} className="animate-spin" /> : editingModuleId ? <Save size={15} /> : <Plus size={15} />}
                {editingModuleId ? "Save module" : "Add module"}
              </button>
              {editingModuleId && <button type="button" onClick={resetModuleForm} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Cancel</button>}
            </div>
          </form>

          <div className="space-y-2">
            {modules.map((item, index) => (
              <article key={item._id} className={`rounded-xl border p-3 ${moduleId === item._id ? "border-indigo-300 bg-indigo-50/60" : "border-slate-200"}`}>
                <div className="flex items-start gap-2">
                  <button type="button" onClick={() => { setModuleId(item._id); setEditingLessonId(""); setLessonDraft(blankLesson); }} className="min-w-0 flex-1 text-left">
                    <span className="text-xs font-bold text-slate-400">{item.order}.</span>
                    <span className="ml-2 font-semibold text-slate-800">{item.title}</span>
                    <span className={`ml-2 inline-flex items-center gap-1 text-xs ${item.isPublished ? "text-emerald-700" : "text-slate-500"}`}>
                      {item.isPublished && <Check size={12} />}{item.isPublished ? "Published" : "Draft"}
                    </span>
                    {item.description && <span className="mt-1 block line-clamp-2 text-xs font-normal text-slate-500">{item.description}</span>}
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <OrderButton label={`Move ${item.title} up`} disabled={index === 0 || Boolean(ordering)} onClick={() => void reorderModule(item, -1)} loading={ordering === `module-${item._id}`} icon={ArrowUp} />
                    <OrderButton label={`Move ${item.title} down`} disabled={index === modules.length - 1 || Boolean(ordering)} onClick={() => void reorderModule(item, 1)} loading={ordering === `module-${item._id}`} icon={ArrowDown} />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-2">
                  <button type="button" onClick={() => void toggleModulePublished(item)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700">{item.isPublished ? "Unpublish" : "Publish"}</button>
                  <button type="button" onClick={() => editModule(item)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget({ type: "module", item })} aria-label={`Delete ${item.title}`} className="ml-auto rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>
                </div>
              </article>
            ))}
            {!loadingModules && !modules.length && <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No modules yet. Add the first module above.</p>}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Lessons</h2>
              <p className="mt-1 text-sm text-slate-500">{selectedModule?.title || "Select a module to manage its lessons"}</p>
            </div>
            {selectedModule && (
              <Link
                to={`/instructor/materials?courseId=${courseId}&moduleId=${moduleId}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FileText size={14} /> Module resources
              </Link>
            )}
          </header>

          {moduleId && (
            <form onSubmit={(event) => void saveLesson(event)} className="space-y-4 rounded-xl bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-800">{editingLessonId ? "Edit lesson" : "Add a lesson"}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Lesson title
                  <input required minLength={3} maxLength={150} value={lessonDraft.title} onChange={(event) => updateLessonDraft({ title: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Lesson description
                  <textarea maxLength={2000} rows={2} value={lessonDraft.description} onChange={(event) => updateLessonDraft({ description: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Duration (minutes)
                  <input type="number" min={0} max={10000} step={1} value={lessonDraft.duration} onChange={(event) => updateLessonDraft({ duration: Number(event.target.value) })} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Video URL <span className="font-normal text-slate-400">(optional)</span>
                  <input type="url" maxLength={2048} value={lessonDraft.videoUrl} onChange={(event) => updateLessonDraft({ videoUrl: event.target.value })} placeholder="https://…" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
                  <span className="mt-1 block text-xs font-normal text-slate-500">YouTube, Vimeo, or a direct MP4/WebM video link.</span>
                </label>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                Learning content <span className="font-normal text-slate-500">(written content or video URL required)</span>
                <span className="mt-1.5 block">
                  <LessonContentEditor value={lessonDraft.content} onChange={(content) => updateLessonDraft({ content })} disabled={saving} />
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                  {editingLessonId ? "Save lesson" : "Add lesson"}
                </button>
                {editingLessonId && <button type="button" onClick={() => { setEditingLessonId(""); setLessonDraft(blankLesson); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Cancel</button>}
              </div>
            </form>
          )}

          {loadingLessons ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin" />Loading lessons…</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lessons.map((item, index) => (
                <article key={item._id} className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-800"><span className="mr-2 text-xs text-slate-400">{item.order}.</span>{item.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.duration} min · {item.isPublished ? "Published" : "Draft"}{item.videoUrl ? " · Video attached" : ""}</p>
                      {item.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.description}</p>}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <OrderButton label={`Move ${item.title} up`} disabled={index === 0 || Boolean(ordering)} onClick={() => void reorderLesson(item, -1)} loading={ordering === `lesson-${item._id}`} icon={ArrowUp} />
                      <OrderButton label={`Move ${item.title} down`} disabled={index === lessons.length - 1 || Boolean(ordering)} onClick={() => void reorderLesson(item, 1)} loading={ordering === `lesson-${item._id}`} icon={ArrowDown} />
                      <button type="button" onClick={() => void toggleLessonPublished(item)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">{item.isPublished ? "Unpublish" : "Publish"}</button>
                      <button type="button" onClick={() => setPreviewLessonId((current) => current === item._id ? "" : item._id)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">{previewLessonId === item._id ? "Hide preview" : "Preview"}</button>
                      <button type="button" onClick={() => editLesson(item)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">Edit</button>
                      <Link to={`/instructor/materials?courseId=${courseId}&moduleId=${moduleId}&lessonId=${item._id}`} aria-label={`Manage resources for ${item.title}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"><ExternalLink size={15} /></Link>
                      <button type="button" onClick={() => setDeleteTarget({ type: "lesson", item })} aria-label={`Delete ${item.title}`} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>
                    </div>
                  </div>
                  {previewLessonId === item._id && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      {item.description && <p className="mb-3 text-sm font-medium text-slate-600">{item.description}</p>}
                      {item.videoUrl && <a className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 underline" href={item.videoUrl} target="_blank" rel="noreferrer"><Video size={15} />Open lesson video</a>}
                      {item.content ? <LessonContent value={item.content} /> : <p className="text-sm text-slate-500">Video-based lesson.</p>}
                    </div>
                  )}
                </article>
              ))}
              {moduleId && !lessons.length && <p className="py-8 text-center text-sm text-slate-500">No lessons in this module yet. Add a lesson above.</p>}
              {!moduleId && <p className="py-8 text-center text-sm text-slate-500">Choose or create a module before adding lessons.</p>}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.type === "module" ? "Delete module?" : "Delete lesson?"}
        description={
          deleteTarget?.type === "module"
            ? `Delete "${deleteTarget.item.title}"? Modules that contain lessons or materials cannot be deleted.`
            : `Delete "${deleteTarget?.item.title}"? Lessons with progress or learning materials cannot be deleted.`
        }
        confirmLabel="Delete"
        tone="danger"
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function OrderButton({
  label,
  disabled,
  loading,
  onClick,
  icon: Icon,
}: {
  label: string;
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
  icon: typeof ArrowUp;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
    >
      {loading ? <LoaderCircle size={15} className="animate-spin" /> : <Icon size={15} />}
    </button>
  );
}

function getErrorMessage(reason: unknown) {
  return (
    (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
    (reason instanceof Error ? reason.message : "Request failed. Please try again.")
  );
}
