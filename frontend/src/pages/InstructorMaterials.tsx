import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, FileText, LoaderCircle, RefreshCw, Trash2, Upload } from "lucide-react";
import { getAvailableCourses, type Course } from "../services/course.service";
import { getModulesByCourse, type CourseModule } from "../services/module.service";
import { getLessonsByModule, type Lesson } from "../services/lesson.service";
import { deleteCourseMaterial, getCourseMaterials, type LearningMaterial, updateCourseMaterial, uploadCourseMaterial } from "../services/material.service";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const acceptedFiles: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

const getErrorMessage = (reason: unknown) =>
  (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
  (reason instanceof Error ? reason.message : "Request failed. Please try again.");

export default function InstructorMaterials() {
  const [searchParams] = useSearchParams();
  const requestedCourseId = searchParams.get("courseId") || "";
  const requestedModuleId = searchParams.get("moduleId") || "";
  const requestedLessonId = searchParams.get("lessonId") || "";
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState(requestedCourseId);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [moduleId, setModuleId] = useState(requestedModuleId);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonId, setLessonId] = useState(requestedLessonId);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [publishAfterUpload, setPublishAfterUpload] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingMaterialId, setUpdatingMaterialId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      let courseList = courses;
      if (!courseList.length) {
        const result = await getAvailableCourses(1, 50);
        courseList = result.data;
        setCourses(courseList);
        setCourseId((current) => current || courseList[0]?._id || "");
      }
      const selectedCourseId = courseList.some((course) => course._id === courseId)
        ? courseId
        : courseList.find((course) => course._id === requestedCourseId)?._id ||
          courseList[0]?._id ||
          "";
      setCourseId(selectedCourseId);
      setMaterials(selectedCourseId ? await getCourseMaterials(selectedCourseId) : []);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [courseId, courses, requestedCourseId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    let active = true;
    if (!courseId) {
      const timer = window.setTimeout(() => {
        if (active) {
          setModules([]);
          setModuleId("");
        }
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }
    getModulesByCourse(courseId)
      .then((result) => {
        if (active) {
          setModules(result);
          setModuleId((current) => result.some((module) => module._id === current) ? current : "");
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(getErrorMessage(reason));
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  useEffect(() => {
    let active = true;
    if (!moduleId) {
      const timer = window.setTimeout(() => {
        if (active) {
          setLessons([]);
          setLessonId("");
        }
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }
    getLessonsByModule(moduleId)
      .then((result) => {
        if (active) {
          setLessons(result);
          setLessonId((current) => result.some((lesson) => lesson._id === current) ? current : "");
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(getErrorMessage(reason));
      });
    return () => {
      active = false;
    };
  }, [moduleId]);

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] || null;
    setFile(null);
    setError("");
    if (!selected) return;
    const extension = selected.name.slice(selected.name.lastIndexOf(".")).toLowerCase();
    if (selected.size > MAX_FILE_BYTES) {
      setError("File size must be 10 MB or less.");
      event.target.value = "";
      return;
    }
    if (!acceptedFiles[extension] || selected.type !== acceptedFiles[extension]) {
      setError("Choose a valid PDF, DOCX, or UTF-8 text file.");
      event.target.value = "";
      return;
    }
    setFile(selected);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !courseId) return;
    setSaving(true);
    setUploadProgress(0);
    setError("");
    setNotice("");
    try {
      await uploadCourseMaterial({
        file,
        courseId,
        title: title.trim(),
        description: description.trim(),
        moduleId: moduleId || undefined,
        lessonId: lessonId || undefined,
        isPublished: publishAfterUpload,
        onProgress: setUploadProgress,
      });
      setTitle("");
      setDescription("");
      setPublishAfterUpload(false);
      setFile(null);
      setModuleId("");
      setLessonId("");
      const picker = document.getElementById("material-file") as HTMLInputElement | null;
      if (picker) picker.value = "";
      setNotice("Material uploaded successfully.");
      await load();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setSaving(false);
      setUploadProgress(0);
    }
  };

  const remove = async (item: LearningMaterial) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    setError("");
    try {
      await deleteCourseMaterial(item._id);
      setNotice("Material deleted.");
      await load();
    } catch (reason) {
      setError(getErrorMessage(reason));
    }
  };

  const togglePublished = async (item: LearningMaterial) => {
    setUpdatingMaterialId(item._id);
    setError("");
    try {
      const updated = await updateCourseMaterial(item._id, {
        isPublished: !item.isPublished,
      });
      setMaterials((current) =>
        current.map((material) =>
          material._id === updated._id
            ? { ...material, isPublished: updated.isPublished }
            : material
        )
      );
      setNotice(updated.isPublished ? "Material published for enrolled students." : "Material unpublished.");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setUpdatingMaterialId("");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-indigo-600">Instructor Studio</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Learning materials</h1>
          <p className="mt-2 text-slate-600">Upload validated PDF, DOCX, and UTF-8 text files to your courses.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </header>

      {error && <div role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={18} />{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

      <form onSubmit={(event) => void submit(event)} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">
          Course
          <select required value={courseId} onChange={(event) => { setCourseId(event.target.value); setModuleId(""); setLessonId(""); setModules([]); setLessons([]); }} className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2.5">
            {courses.length ? courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>) : <option value="">No courses</option>}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Module <span className="font-normal text-slate-500">(optional)</span>
          <select value={moduleId} onChange={(event) => { setModuleId(event.target.value); setLessonId(""); setLessons([]); }} disabled={!modules.length} className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 disabled:bg-slate-50">
            <option value="">Course-level material</option>
            {modules.map((module) => <option key={module._id} value={module._id}>{module.title}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Lesson <span className="font-normal text-slate-500">(optional)</span>
          <select value={lessonId} onChange={(event) => setLessonId(event.target.value)} disabled={!moduleId || !lessons.length} className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 disabled:bg-slate-50">
            <option value="">No lesson association</option>
            {lessons.map((lesson) => <option key={lesson._id} value={lesson._id}>{lesson.title}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Material title
          <input required minLength={2} maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          Description
          <textarea maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2.5" />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          File (PDF, DOCX, TXT; up to 10 MB)
          <input id="material-file" required type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={chooseFile} disabled={saving} className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
          <input type="checkbox" checked={publishAfterUpload} onChange={(event) => setPublishAfterUpload(event.target.checked)} className="mt-1 accent-indigo-600" />
          <span><strong>Make available to enrolled students</strong><span className="block text-xs font-normal text-slate-500">Private course materials are only visible after they are published and the student is enrolled.</span></span>
        </label>
        {saving && (
          <div className="sm:col-span-2" role="progressbar" aria-label="File upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}>
            <div className="mb-1 flex justify-between text-xs text-slate-600"><span>Uploading securely…</span><span>{uploadProgress}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600 transition-[width]" style={{ width: `${uploadProgress}%` }} /></div>
          </div>
        )}
        <button type="submit" disabled={saving || !courseId || !file} className="inline-flex w-fit items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          <Upload size={16} />{saving ? "Uploading…" : "Upload material"}
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <header className="border-b border-slate-100 p-5"><h2 className="font-bold text-slate-900">Course materials</h2></header>
        {loading ? <div className="flex justify-center p-10 text-slate-500"><LoaderCircle className="animate-spin" /></div> :
          materials.length ? <div className="divide-y divide-slate-100">{materials.map((item) => (
            <article key={item._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3"><FileText className="shrink-0 text-indigo-600" /><div className="min-w-0">
                <a href={item.fileUrl} target="_blank" rel="noreferrer" className="block truncate font-semibold text-indigo-700 hover:underline">{item.title}</a>
                <p className="text-xs text-slate-500">{item.fileName} · {Math.ceil(item.fileSize / 1024)} KB · {item.fileType.toUpperCase()} · {item.isPublished ? "Published" : "Draft"}</p>
              </div></div>
              <button type="button" onClick={() => void togglePublished(item)} disabled={updatingMaterialId === item._id} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">
                {updatingMaterialId === item._id ? "Saving…" : item.isPublished ? "Unpublish" : "Publish"}
              </button>
              <button type="button" onClick={() => void remove(item)} aria-label={`Delete ${item.title}`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16} /></button>
            </article>
          ))}</div> : <p className="p-10 text-center text-sm text-slate-500">No materials uploaded to this course.</p>}
      </section>
    </div>
  );
}
