import { useEffect, useState } from "react";
import { AlertCircle, Award, BookOpenCheck, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, Search, TrendingUp, Users } from "lucide-react";
import type { Course } from "../../services/course.service";
import {
  getInstructorCourseAnalytics,
  getInstructorCourseStudents,
  getInstructorOverview,
  type InstructorCourseAnalytics,
  type InstructorOverview,
  type InstructorStudentPage,
} from "../../services/instructorAnalytics.service";

const PAGE_SIZE = 10;

export default function InstructorAnalyticsPanel({ courses }: { courses: Course[] }) {
  const [overview, setOverview] = useState<InstructorOverview | null>(null);
  const [overviewError, setOverviewError] = useState("");
  const [courseId, setCourseId] = useState(courses[0]?._id ?? "");
  const [analytics, setAnalytics] = useState<InstructorCourseAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [studentPage, setStudentPage] = useState<InstructorStudentPage | null>(null);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const request = window.setTimeout(() => {
      void getInstructorOverview().then(setOverview).catch((reason: unknown) => {
        const response = reason as { response?: { data?: { message?: string } } };
        setOverviewError(response.response?.data?.message || "Instructor summary could not be loaded.");
      });
    }, 0);
    return () => window.clearTimeout(request);
  }, []);

  useEffect(() => {
    if (!courseId) return;
    let current = true;
    const request = window.setTimeout(() => {
      setAnalyticsLoading(true);
      setAnalyticsError("");
      void getInstructorCourseAnalytics(courseId).then((result) => {
        if (current) setAnalytics(result);
      }).catch((reason: unknown) => {
        if (!current) return;
        const response = reason as { response?: { data?: { message?: string } } };
        setAnalyticsError(response.response?.data?.message || "Course analytics could not be loaded.");
        setAnalytics(null);
      }).finally(() => { if (current) setAnalyticsLoading(false); });
    }, 0);
    return () => { current = false; window.clearTimeout(request); };
  }, [courseId]);

  useEffect(() => {
    if (!courseId) return;
    let current = true;
    const request = window.setTimeout(() => {
      setStudentsLoading(true);
      setStudentsError("");
      void getInstructorCourseStudents(courseId, { page, limit: PAGE_SIZE, status: status || undefined, search: search.trim() || undefined }).then((result) => {
        if (current) setStudentPage(result);
      }).catch((reason: unknown) => {
        if (!current) return;
        const response = reason as { response?: { data?: { message?: string } } };
        setStudentsError(response.response?.data?.message || "Student progress could not be loaded.");
        setStudentPage(null);
      }).finally(() => { if (current) setStudentsLoading(false); });
    }, search ? 250 : 0);
    return () => { current = false; window.clearTimeout(request); };
  }, [courseId, page, search, status]);

  return <section className="space-y-7" aria-label="Instructor analytics">
    <section aria-labelledby="instructor-overview-heading"><div className="mb-4"><h2 id="instructor-overview-heading" className="text-xl font-bold text-slate-900">Teaching overview</h2><p className="mt-1 text-sm text-slate-500">Enrollment and assessment totals for your courses.</p></div>{overviewError ? <InlineError message={overviewError}/> : overview ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={Users} label="Enrolled students" value={overview.enrollments.totalStudents}/><Metric icon={BookOpenCheck} label="Quiz attempts" value={overview.quizzes.totalAttempts}/><Metric icon={TrendingUp} label="Average quiz score" value={percent(overview.quizzes.averagePercentage)}/><Metric icon={CheckCircle2} label="Passed attempts" value={overview.quizzes.passedAttempts}/></div> : <Loading text="Loading instructor overview…"/>}</section>

    <section aria-labelledby="course-analytics-heading" className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="course-analytics-heading" className="text-xl font-bold text-slate-900">Course analytics</h2><p className="mt-1 text-sm text-slate-500">Enrollment, lesson progress, and quiz outcomes for one course.</p></div><label className="text-sm font-medium text-slate-700">Selected course<select value={courseId} onChange={(event) => { setCourseId(event.target.value); setPage(1); }} className="mt-1 block min-w-56 rounded-xl border border-slate-300 bg-white px-3 py-2.5">{courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label></div>
      {analyticsError ? <InlineError message={analyticsError}/> : analyticsLoading ? <Loading text="Loading course analytics…"/> : analytics ? <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={Users} label="Enrolled" value={analytics.enrollments.total}/><Metric icon={CheckCircle2} label="Completed enrollments" value={analytics.enrollments.completed}/><Metric icon={TrendingUp} label="In progress" value={analytics.enrollments.inProgress}/><Metric icon={BookOpenCheck} label="Average completion" value={percent(analytics.progress.averageCompletionPercentage)}/></div><div className="grid gap-4 xl:grid-cols-2"><QuizResults analytics={analytics}/><RecentScores analytics={analytics}/></div></> : <Empty text="No course analytics are available."/>}
    </section>

    <section aria-labelledby="student-progress-heading"><div className="mb-4"><h2 id="student-progress-heading" className="text-xl font-bold text-slate-900">Student progress</h2><p className="mt-1 text-sm text-slate-500">Student records for the selected course, sorted by enrollment date.</p></div><div className="mb-4 flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input aria-label="Search students" placeholder="Search name or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"/></label><select aria-label="Enrollment status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
      {studentsError ? <InlineError message={studentsError}/> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">{studentsLoading && <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 text-sm text-slate-500"><LoaderCircle size={15} className="animate-spin"/>Updating student list…</div>}{!studentPage || studentPage.students.length === 0 ? <Empty text={studentsLoading ? "Loading students…" : "No matching enrolled students were found."}/> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Lessons</th><th className="px-4 py-3">Completion</th><th className="px-4 py-3">Quiz results</th><th className="px-4 py-3">Enrolled</th><th className="px-4 py-3">Last progress update</th></tr></thead><tbody className="divide-y divide-slate-100">{studentPage.students.map((student) => <tr key={student.enrollmentId}><td className="px-4 py-3"><p className="font-semibold text-slate-800">{student.student.name}</p><p className="text-xs text-slate-500">{student.student.email}</p></td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${student.status === "completed" ? "bg-emerald-50 text-emerald-700" : student.status === "active" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{student.status}</span></td><td className="px-4 py-3 text-slate-600">{student.completedLessons} / {student.totalLessons}</td><td className="px-4 py-3">{student.completionPercentage === null ? "—" : <div className="flex min-w-32 items-center gap-2"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, Math.max(0, student.completionPercentage))}%` }}/></div><span className="w-9 text-right text-xs font-semibold">{student.completionPercentage}%</span></div>}</td><td className="px-4 py-3 text-slate-600">{student.scoredQuizAttempts ? <><span className="font-semibold text-slate-800">{student.averageQuizPercentage}%</span><span className="block text-xs text-slate-500">{student.quizAttempts} attempts · {student.passedQuizAttempts} passed</span></> : <span>{student.quizAttempts ? `No scored result · ${student.quizAttempts} attempts` : "No attempts"}</span>}</td><td className="px-4 py-3 text-slate-600">{date(student.enrolledAt)}</td><td className="px-4 py-3 text-slate-600">{student.lastProgressAt ? date(student.lastProgressAt) : "No progress recorded"}</td></tr>)}</tbody></table></div>}{studentPage && <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3"><p className="text-xs text-slate-500">{studentPage.pagination.total} records · Page {studentPage.pagination.page} of {Math.max(1, studentPage.pagination.totalPages)}</p><div className="flex gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1 || studentsLoading} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={16}/></button><button type="button" aria-label="Next page" disabled={page >= studentPage.pagination.totalPages || studentsLoading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>}</div>}
    </section>
  </section>;
}

function Metric({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string | number }) { return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={20}/></div><p className="mt-4 text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p></article>; }
function Loading({ text }: { text: string }) { return <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin text-indigo-600"/>{text}</div>; }
function InlineError({ message }: { message: string }) { return <div role="alert" className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><AlertCircle size={17} className="shrink-0"/>{message}</div>; }
function Empty({ text }: { text: string }) { return <div className="p-8 text-center text-sm text-slate-500">{text}</div>; }
function percent(value: number | null) { return value === null ? "—" : `${value}%`; }
function date(value: string) { const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString(); }

function QuizResults({ analytics }: { analytics: InstructorCourseAnalytics }) {
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-slate-900">Quiz results</h3><p className="mt-1 text-xs text-slate-500">Score averages use evaluated and expired attempts.</p></div>{analytics.quizzes.results.length === 0 ? <Empty text="No quizzes are linked to this course."/> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Quiz</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Attempts</th><th className="px-4 py-3">Average</th><th className="px-4 py-3">Passed / failed</th></tr></thead><tbody className="divide-y divide-slate-100">{analytics.quizzes.results.map((quiz) => <tr key={quiz.quizId}><td className="px-4 py-3 font-semibold text-slate-800">{quiz.quizTitle}</td><td className="px-4 py-3 capitalize text-slate-600">{quiz.status}</td><td className="px-4 py-3 text-slate-600">{quiz.totalAttempts}</td><td className="px-4 py-3 font-semibold text-slate-800">{percent(quiz.averagePercentage)}</td><td className="px-4 py-3 text-slate-600">{quiz.passedAttempts} / {quiz.failedAttempts}</td></tr>)}</tbody></table></div>}</article>;
}

function RecentScores({ analytics }: { analytics: InstructorCourseAnalytics }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Award size={18} className="text-indigo-600"/><h3 className="font-bold text-slate-900">Recent quiz performance</h3></div>{analytics.quizzes.recentPerformance.length === 0 ? <Empty text="No submitted quiz attempts yet."/> : <div className="mt-4 space-y-4">{analytics.quizzes.recentPerformance.slice(0, 6).map((attempt, index) => <div key={`${attempt.quizId}-${attempt.submittedAt ?? index}`}><div className="flex flex-wrap justify-between gap-2 text-sm"><div><p className="font-semibold text-slate-800">{attempt.quizTitle}</p><p className="text-xs text-slate-500">{attempt.studentName} · {date(attempt.submittedAt ?? "")}</p></div><span className="font-semibold text-slate-800">{attempt.percentage}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${attempt.isPassed ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${Math.min(100, Math.max(0, attempt.percentage))}%` }}/></div><p className="mt-1 text-xs text-slate-500">{attempt.obtainedMarks} / {attempt.totalMarks} marks · {attempt.status === "expired" ? "Expired" : attempt.isPassed ? "Passed" : "Not passed"}</p></div>)}</div>}</article>;
}
