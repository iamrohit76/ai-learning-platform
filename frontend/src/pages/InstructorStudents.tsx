import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Eye, LoaderCircle, RefreshCw, Search, Users, X } from "lucide-react";
import { getAvailableCourses, type Course } from "../services/course.service";
import { getInstructorCourseStudents, getInstructorStudentProgress, type InstructorStudentLessonDetails, type InstructorStudentProgress } from "../services/instructorAnalytics.service";

export default function InstructorStudents() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [students, setStudents] = useState<InstructorStudentProgress[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentDetails, setStudentDetails] = useState<InstructorStudentLessonDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const detailRequestId = useRef(0);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      let list = courses;
      if (!list.length) {
        const response = await getAvailableCourses(1, 50);
        list = response.data;
        setCourses(list);
        if (!courseId && list[0]) setCourseId(list[0]._id);
      }
      const id = courseId || list[0]?._id;
      if (!id) { setStudents([]); return; }
      const result = await getInstructorCourseStudents(id, { page, limit: 10, search: search.trim() || undefined });
      setStudents(result.students);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Student progress could not be loaded.");
    } finally { setLoading(false); }
  }, [courseId, courses, page, search]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), search ? 250 : 0); return () => window.clearTimeout(timer); }, [load, search]);
  const closeStudentProgress = useCallback(() => {
    detailRequestId.current += 1;
    setSelectedStudentId(null);
  }, []);
  useEffect(() => {
    if (!selectedStudentId) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeStudentProgress();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeStudentProgress, selectedStudentId]);

  const openStudentProgress = async (studentId: string) => {
    if (!courseId) return;
    const requestId = ++detailRequestId.current;
    setSelectedStudentId(studentId);
    setStudentDetails(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const details = await getInstructorStudentProgress(courseId, studentId);
      if (detailRequestId.current === requestId) setStudentDetails(details);
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      if (detailRequestId.current === requestId) {
        setDetailError(response.response?.data?.message || "Lesson progress could not be loaded.");
      }
    } finally {
      if (detailRequestId.current === requestId) setDetailLoading(false);
    }
  };

  return <div className="mx-auto max-w-7xl space-y-6"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-indigo-600">Instructor workspace</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Students & progress</h1><p className="mt-2 text-slate-600">Review enrollment, lesson completion, and quiz performance for your courses.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"><RefreshCw size={16}/>Refresh</button></header>
    <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2"><label htmlFor="instructor-course" className="text-sm font-semibold text-slate-700">Course<select id="instructor-course" value={courseId} onChange={(event) => { setCourseId(event.target.value); setPage(1); }} className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2.5">{courses.length ? courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>) : <option value="">No courses available</option>}</select></label><label htmlFor="instructor-student-search" className="text-sm font-semibold text-slate-700">Search students<span className="relative mt-2 block"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input id="instructor-student-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name or email" className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm font-normal"/></span></label></section>
    {error && <div role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={18}/>{error}</div>}
    {loading ? <div className="flex min-h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500"><LoaderCircle className="animate-spin"/><span className="ml-2">Loading students…</span></div> : <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center gap-3 border-b border-slate-100 p-5"><Users className="text-indigo-600"/><div><h2 className="font-bold text-slate-900">Enrolled students</h2><p className="text-sm text-slate-500">{total} student{total === 1 ? "" : "s"} · progress and assessment outcomes</p></div></div>{students.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1120px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Enrollment date</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Lessons</th><th className="px-5 py-3">Completion</th><th className="px-5 py-3">Quiz average</th><th className="px-5 py-3">Quiz outcomes</th><th className="px-5 py-3">Last activity</th><th className="px-5 py-3">Details</th></tr></thead><tbody className="divide-y divide-slate-100">{students.map((student) => <tr key={student.enrollmentId}><td className="px-5 py-4"><p className="font-semibold text-slate-900">{student.student.name}</p><p className="text-xs text-slate-500">{student.student.email}</p></td><td className="px-5 py-4">{student.enrolledAt ? new Date(student.enrolledAt).toLocaleDateString() : "—"}</td><td className="px-5 py-4 capitalize">{student.status}</td><td className="px-5 py-4">{student.completedLessons}/{student.totalLessons}</td><td className="px-5 py-4">{student.completionPercentage === null ? "—" : `${student.completionPercentage}%`}</td><td className="px-5 py-4">{student.averageQuizPercentage === null ? "—" : `${student.averageQuizPercentage}%`}</td><td className="px-5 py-4">{student.passedQuizAttempts} passed · {student.failedQuizAttempts} failed</td><td className="px-5 py-4">{student.lastProgressAt ? new Date(student.lastProgressAt).toLocaleDateString() : "—"}</td><td className="px-5 py-4"><button type="button" onClick={() => void openStudentProgress(student.student.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50" aria-label={`View lesson progress for ${student.student.name}`}><Eye size={14}/>View</button></td></tr>)}</tbody></table></div> : <div className="p-10 text-center text-sm text-slate-500">{search ? "No matching enrolled students." : "No enrolled students for this course yet."}</div>}{totalPages > 1 && <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><p className="text-xs text-slate-500">Page {page} of {totalPages}</p><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16}/></button><button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40" aria-label="Next page"><ChevronRight size={16}/></button></div></footer>}</section>}
    {selectedStudentId && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeStudentProgress(); }}><section role="dialog" aria-modal="true" aria-labelledby="student-progress-title" className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"><header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5"><div><h2 id="student-progress-title" className="text-lg font-bold text-slate-900">{studentDetails?.student.name || "Student lesson progress"}</h2><p className="mt-1 text-sm text-slate-500">{studentDetails?.course.title || "Review published lesson completion and access."}</p></div><button type="button" onClick={closeStudentProgress} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close student progress details"><X size={18}/></button></header>{detailLoading ? <div className="flex min-h-48 items-center justify-center text-slate-500"><LoaderCircle className="animate-spin"/><span className="ml-2">Loading lesson details…</span></div> : detailError ? <p role="alert" className="m-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{detailError}</p> : studentDetails && <div className="max-h-[calc(90vh-78px)] overflow-y-auto p-5"><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Lessons completed</p><p className="mt-1 font-bold text-slate-900">{studentDetails.summary.completedLessons}/{studentDetails.summary.totalLessons}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Course progress</p><p className="mt-1 font-bold text-slate-900">{studentDetails.summary.completionPercentage === null ? "—" : `${studentDetails.summary.completionPercentage}%`}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Last activity</p><p className="mt-1 font-bold text-slate-900">{studentDetails.summary.lastProgressAt ? new Date(studentDetails.summary.lastProgressAt).toLocaleDateString() : "—"}</p></div></div><div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-100">{studentDetails.lessons.length ? studentDetails.lessons.map((lesson) => <div key={lesson.lessonId} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex min-w-0 items-start gap-3"><div className={`mt-0.5 ${lesson.isCompleted ? "text-emerald-600" : "text-slate-300"}`}>{lesson.isCompleted ? <CheckCircle2 size={18}/> : <BookOpen size={18}/>}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{lesson.title}</p><p className="mt-1 text-xs text-slate-500">{lesson.module?.title || "Module"} · {lesson.duration} min</p></div></div><div className="text-right text-xs text-slate-500"><p>{lesson.isCompleted ? `Completed ${lesson.completedAt ? new Date(lesson.completedAt).toLocaleDateString() : ""}` : "Not completed"}</p><p className="mt-1">{lesson.lastAccessedAt ? `Last accessed ${new Date(lesson.lastAccessedAt).toLocaleDateString()}` : "Not accessed"}</p></div></div>) : <p className="p-6 text-center text-sm text-slate-500">No published lessons are available in this course.</p>}</div></div>}</section></div>}
  </div>;
}
