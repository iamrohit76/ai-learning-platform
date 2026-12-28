import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Layers3,
  Megaphone,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { getAvailableCourses, type Course } from "../services/course.service";
import { getInstructorOverview, type InstructorOverview } from "../services/instructorAnalytics.service";
import { useNotifications } from "../hooks/useNotifications";
import { AreaTrendChart, BarComparisonChart, DonutDistributionChart } from "../components/admin/AdminCharts";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import { AdminKpiSkeleton } from "../components/admin/AdminSkeleton";

export default function InstructorDashboard() {
  const [overview, setOverview] = useState<InstructorOverview | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { notifications } = useNotifications();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ov, courseRes] = await Promise.all([
        getInstructorOverview(),
        getAvailableCourses(1, 20),
      ]);
      setOverview(ov);
      setCourses(courseRes.data);
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Instructor dashboard could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const pendingCourses = courses.filter((c) => c.status === "pending" || c.status === "rejected" || c.status === "draft");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Instructor Studio
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Teaching Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live overview of your courses, student enrollments, quiz outcomes, and approval status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <Link
            to="/instructor/courses/create"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus size={16} /> New Course
          </Link>
        </div>
      </header>

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <QuickAction to="/instructor/courses/create" icon={BookOpen} label="Create Course" sub="Start a new draft" color="indigo" />
        <QuickAction to="/instructor/materials" icon={FileText} label="Upload Material" sub="PDF, DOCX, or TXT" color="blue" />
        <QuickAction to="/instructor/quizzes/create" icon={ClipboardList} label="Create Quiz" sub="MCQ & multi-select" color="violet" />
        <QuickAction to="/instructor/ai-quiz-generator" icon={Sparkles} label="AI Quiz Generator" sub="From course files" color="emerald" />
        <QuickAction to="/instructor/announcements" icon={Megaphone} label="Announcement" sub="Notify enrolled learners" color="amber" />
      </section>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="shrink-0" /> {error}
        </div>
      )}

      {/* KPI Grid */}
      {loading && !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <AdminKpiSkeleton count={9} />
        </div>
      ) : overview ? (
        <>
          <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard icon={BookOpen} label="Total Courses" value={overview.courses.total} sub={`${overview.courses.totalModules} modules`} tone="indigo" />
            <StatCard icon={CheckCircle2} label="Published Courses" value={overview.courses.published} sub="Live to students" tone="emerald" />
            <StatCard icon={Layers3} label="Draft Courses" value={overview.courses.draft} sub={`${overview.courses.rejected} rejected`} tone="slate" />
            <StatCard icon={Clock} label="Pending Approval" value={overview.courses.pending} sub="Awaiting admin review" tone="amber" />
            <StatCard icon={Users} label="Total Students" value={overview.enrollments.totalStudents} sub="Unique learners" tone="blue" />
            <StatCard icon={UserCheck} label="Total Enrollments" value={overview.enrollments.totalEnrollments} sub={`${overview.enrollments.completed} completed`} tone="indigo" />
            <StatCard icon={FileText} label="Total Lessons" value={overview.courses.totalLessons} sub="Across all courses" tone="violet" />
            <StatCard icon={ClipboardList} label="Total Quizzes" value={overview.quizzes.total} sub={`${overview.quizzes.published} published`} tone="blue" />
            <StatCard
              icon={TrendingUp}
              label="Avg Performance"
              value={overview.quizzes.averagePercentage === null ? "—" : `${overview.quizzes.averagePercentage}%`}
              sub={`${overview.quizzes.completedAttempts} scored attempts`}
              tone="emerald"
            />
          </section>

          {/* Charts */}
          <section className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <AreaTrendChart
                title="Course Enrollment Activity"
                subtitle="Daily student enrollments across your courses (last 14 days)"
                data={overview.enrollmentTrend}
                color="#4f46e5"
                valueLabel="enrollments"
              />
            </div>
            <DonutDistributionChart
              title="Quiz Pass / Fail Split"
              subtitle="Scored attempts across your quizzes"
              items={[
                { label: "Passed", value: overview.quizzes.passedAttempts },
                { label: "Failed", value: overview.quizzes.failedAttempts },
              ]}
            />
          </section>

          {/* Quiz Score Distribution */}
          {overview.quizzes.results.length > 0 && (
            <BarComparisonChart
              title="Quiz Performance by Assessment"
              subtitle="Average student percentage per quiz"
              data={overview.quizzes.results.slice(0, 6).map((q) => ({
                label: q.quizTitle,
                value: Math.round(q.averagePercentage ?? 0),
              }))}
              valueLabel="%"
            />
          )}

          {/* Recent Activity & Approvals */}
          <section className="grid gap-5 lg:grid-cols-2">
            {/* Recent Enrollments */}
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-bold text-slate-900">Recent Student Enrollments</h2>
                  <p className="text-xs text-slate-500">Latest learners joining your courses</p>
                </div>
                <Link to="/instructor/students" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View all
                </Link>
              </div>
              {overview.recentEnrollments.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No student enrollments yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {overview.recentEnrollments.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{item.studentName}</p>
                        <p className="truncate text-xs text-slate-500">{item.courseTitle}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <AdminStatusBadge status={item.status} />
                        <p className="mt-1 text-[11px] text-slate-400">
                          {new Date(item.enrolledAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* Recent Quiz Attempts */}
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-bold text-slate-900">Recent Quiz Attempts</h2>
                  <p className="text-xs text-slate-500">Latest submitted assessments</p>
                </div>
                <Link to="/instructor/performance" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Performance
                </Link>
              </div>
              {overview.quizzes.recentPerformance.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No quiz attempts recorded yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {overview.quizzes.recentPerformance.slice(0, 6).map((attempt, idx) => (
                    <div key={`${attempt.quizId}-${idx}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{attempt.quizTitle}</p>
                        <p className="truncate text-xs text-slate-500">
                          {attempt.studentName} · {attempt.courseTitle}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          attempt.isPassed ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                        }`}>
                          <Award size={12} /> {attempt.percentage}%
                        </span>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {attempt.obtainedMarks}/{attempt.totalMarks} marks
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* Pending / Draft / Rejected Approval Status */}
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-bold text-slate-900">Course Approval Pipeline</h2>
                  <p className="text-xs text-slate-500">Draft, pending review, and rejected courses</p>
                </div>
                <Link to="/instructor/courses" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Manage courses
                </Link>
              </div>
              {pendingCourses.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">All your courses are published or archived.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {pendingCourses.slice(0, 5).map((course) => (
                    <div key={course._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <Link
                          to={`/instructor/courses/${course._id}`}
                          className="truncate font-semibold text-slate-800 hover:text-indigo-600 block"
                        >
                          {course.title}
                        </Link>
                        {course.status === "rejected" && course.review?.rejectionReason && (
                          <p className="truncate text-xs text-rose-600">
                            Reason: {course.review.rejectionReason}
                          </p>
                        )}
                      </div>
                      <AdminStatusBadge status={course.status} />
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* Recent Notifications */}
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Bell size={16} className="text-indigo-600" />
                  <div>
                    <h2 className="font-bold text-slate-900">Recent Notifications</h2>
                    <p className="text-xs text-slate-500">Course reviews and platform updates</p>
                  </div>
                </div>
                <Link to="/instructor/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View all
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">You have no notifications yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {notifications.slice(0, 5).map((n) => (
                    <div key={n._id} className="py-2.5 text-sm">
                      <p className="font-semibold text-slate-800">{n.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}

function QuickAction({
  to,
  icon: Icon,
  label,
  sub,
  color,
}: {
  to: string;
  icon: typeof BookOpen;
  label: string;
  sub: string;
  color: "indigo" | "blue" | "violet" | "emerald" | "amber";
}) {
  const palette: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
    >
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${palette[color]}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-slate-900">{label}</p>
        <p className="truncate text-xs text-slate-500">{sub}</p>
      </div>
    </Link>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: typeof BookOpen;
  label: string;
  value: string | number;
  sub: string;
  tone: "indigo" | "emerald" | "slate" | "amber" | "blue" | "violet";
}) {
  const tones: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-100 text-slate-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className={`grid h-8 w-8 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon size={16} />
        </span>
      </div>
      <p className="mt-2.5 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </article>
  );
}
