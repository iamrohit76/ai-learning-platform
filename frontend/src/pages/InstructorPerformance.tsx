import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlertCircle, Award, BookOpen, ClipboardCheck, LoaderCircle, RefreshCw, Users } from "lucide-react";
import { AreaTrendChart, BarComparisonChart, DonutDistributionChart } from "../components/admin/AdminCharts";
import { getAvailableCourses, type Course } from "../services/course.service";
import {
  getInstructorCourseAnalytics,
  getInstructorOverview,
  type InstructorCourseAnalytics,
  type InstructorOverview,
} from "../services/instructorAnalytics.service";

const getErrorMessage = (reason: unknown) =>
  (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
  (reason instanceof Error ? reason.message : "Could not load instructor performance.");

export default function InstructorPerformance() {
  const [overview, setOverview] = useState<InstructorOverview | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [courseAnalytics, setCourseAnalytics] = useState<InstructorCourseAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courseError, setCourseError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextOverview, courseResponse] = await Promise.all([
        getInstructorOverview(),
        getAvailableCourses(1, 50),
      ]);
      setOverview(nextOverview);
      setCourses(courseResponse.data);
      setCourseId((current) => current || courseResponse.data[0]?._id || "");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadOverview(), 0);
    return () => window.clearTimeout(timer);
  }, [loadOverview]);

  useEffect(() => {
    if (!courseId) {
      return;
    }
    let active = true;
    getInstructorCourseAnalytics(courseId)
      .then((result) => {
        if (active) setCourseAnalytics(result);
      })
      .catch((reason: unknown) => {
        if (active) setCourseError(getErrorMessage(reason));
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Instructor Studio</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Performance & insights</h1>
          <p className="mt-1 text-sm text-slate-600">Student progress and assessment outcomes from your courses.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="flex min-h-56 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <LoaderCircle size={18} className="animate-spin" /> Loading performance…
        </div>
      ) : overview ? (
        <>
          <section aria-label="Performance summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Users} label="Enrolled students" value={overview.enrollments.totalStudents} detail={`${overview.enrollments.totalEnrollments} active or completed enrollments`} />
            <MetricCard icon={BookOpen} label="Average course completion" value={courseAnalytics?.progress.averageCompletionPercentage == null ? "—" : `${courseAnalytics.progress.averageCompletionPercentage}%`} detail={courseAnalytics?.course.title || "Select a course"} />
            <MetricCard icon={Award} label="Average quiz score" value={overview.quizzes.averagePercentage == null ? "—" : `${overview.quizzes.averagePercentage}%`} detail={`${overview.quizzes.completedAttempts} scored attempts`} />
            <MetricCard icon={ClipboardCheck} label="Quiz pass rate" value={overview.quizzes.completedAttempts ? `${Math.round(overview.quizzes.passedAttempts / overview.quizzes.completedAttempts * 100)}%` : "—"} detail={`${overview.quizzes.passedAttempts} passed · ${overview.quizzes.failedAttempts} failed`} />
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <AreaTrendChart
              title="Enrollment trend"
              subtitle="Daily enrollments across your courses over the last 14 days"
              data={overview.enrollmentTrend}
              valueLabel="enrollments"
            />
            <DonutDistributionChart
              title="Assessment outcomes"
              subtitle="Completed scored attempts"
              items={[
                { label: "Passed", value: overview.quizzes.passedAttempts, color: "#10b981" },
                { label: "Failed", value: overview.quizzes.failedAttempts, color: "#f59e0b" },
              ]}
            />
          </section>

          <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <label htmlFor="performance-course" className="text-sm font-semibold text-slate-800">Course performance</label>
              <select
                id="performance-course"
                value={courseId}
                onChange={(event) => { setCourseId(event.target.value); setCourseError(""); }}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {courses.length ? courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>) : <option value="">No courses available</option>}
              </select>
              {courseError && <p role="alert" className="mt-3 text-sm text-rose-700">{courseError}</p>}
              {Boolean(courseId) && !courseError && courseAnalytics?.course.courseId !== courseId ? (
                <div className="flex items-center gap-2 py-10 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin" /> Loading course metrics…</div>
              ) : courseAnalytics?.course.courseId === courseId ? (
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <SmallMetric label="Students" value={courseAnalytics.enrollments.total} />
                  <SmallMetric label="In progress" value={courseAnalytics.enrollments.inProgress} />
                  <SmallMetric label="Lessons completed" value={courseAnalytics.progress.completedLessons} />
                  <SmallMetric label="Published lessons" value={courseAnalytics.progress.totalLessons} />
                  <SmallMetric label="Quiz attempts" value={courseAnalytics.quizzes.completedAttempts} />
                  <SmallMetric label="Quiz average" value={courseAnalytics.quizzes.averagePercentage == null ? "—" : `${courseAnalytics.quizzes.averagePercentage}%`} />
                </div>
              ) : !courseError ? (
                <p className="py-10 text-center text-sm text-slate-500">Create a course to see course performance.</p>
              ) : null}
            </div>
            <BarComparisonChart
              title="Average score by quiz"
              subtitle="Based on scored student attempts"
              data={overview.quizzes.results
                .filter((quiz) => quiz.averagePercentage !== null)
                .slice(0, 8)
                .map((quiz) => ({ label: quiz.quizTitle, value: Math.round(quiz.averagePercentage ?? 0) }))}
              color="#4f46e5"
              valueLabel="%"
            />
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <DataList title="Students who may need support" subtitle="Learners with a scored quiz average below 60%">
              {overview.quizzes.studentsNeedingSupport.length ? overview.quizzes.studentsNeedingSupport.map((student) => (
                <div key={student.studentId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{student.name}</p><p className="truncate text-xs text-slate-500">{student.email}</p></div>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{student.averagePercentage}% · {student.failedAttempts} failed</span>
                </div>
              )) : <p className="py-8 text-center text-sm text-slate-500">No learners currently meet this support signal.</p>}
            </DataList>
            <DataList title="Recent quiz attempts" subtitle="Latest submissions for your assessments">
              {overview.quizzes.recentPerformance.length ? overview.quizzes.recentPerformance.slice(0, 6).map((attempt, index) => (
                <div key={`${attempt.quizId}-${attempt.studentName}-${index}`} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{attempt.studentName}</p><p className="truncate text-xs text-slate-500">{attempt.quizTitle} · {attempt.courseTitle}</p></div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${attempt.isPassed ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{attempt.percentage}%</span>
                </div>
              )) : <p className="py-8 text-center text-sm text-slate-500">No scored attempts yet.</p>}
            </DataList>
          </section>
        </>
      ) : null}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, detail }: { icon: typeof Users; label: string; value: string | number; detail: string }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">{label}</span><Icon size={17} className="text-indigo-600" /></div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 truncate text-xs text-slate-500">{detail}</p>
    </article>
  );
}

function SmallMetric({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-bold text-slate-900">{value}</p></div>;
}

function DataList({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-0.5 text-xs text-slate-500">{subtitle}</p><div className="mt-3 divide-y divide-slate-100">{children}</div></article>;
}
