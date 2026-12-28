import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Flag,
  GraduationCap,
  Megaphone,
  RefreshCw,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import AdminStatCard from "../components/admin/AdminStatCard";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import { AdminChartSkeleton, AdminKpiSkeleton } from "../components/admin/AdminSkeleton";
import {
  ActivityOverlayChart,
  AreaTrendChart,
  BarComparisonChart,
  DonutDistributionChart,
} from "../components/admin/AdminCharts";
import { getPlatformAnalytics, type PlatformAnalytics } from "../services/adminAnalytics.service";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
};

const formatRelative = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  const diffMin = Math.floor((Date.now() - parsed.getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return parsed.toLocaleDateString();
};

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAnalytics(await getPlatformAnalytics(days));
    } catch (reason) {
      const response = reason as { response?: { status?: number; data?: { message?: string } } };
      setError(
        response.response?.status === 403
          ? "Only administrators can view platform analytics."
          : response.response?.data?.message || "Platform analytics could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading && !analytics) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-14 w-72 animate-pulse rounded-xl bg-slate-200" />
        <AdminKpiSkeleton count={8} />
        <div className="grid gap-5 xl:grid-cols-2">
          <AdminChartSkeleton />
          <AdminChartSkeleton />
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="mx-auto max-w-3xl">
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-2 font-semibold text-amber-900">
            <AlertCircle size={19} /> Platform overview unavailable
          </div>
          <p role="alert" className="mt-2 text-sm text-amber-800">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RefreshCw size={16} /> Retry
          </button>
        </section>
      </div>
    );
  }

  if (!analytics) return null;

  const passRate = analytics.quizzes.completedAttempts
    ? Math.round((analytics.quizzes.passedAttempts / analytics.quizzes.completedAttempts) * 100)
    : null;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Activity size={15} /> Platform Command Center
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time metrics across users, courses, approvals, assessments, and platform activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="admin-trend-days" className="sr-only">Trend range</label>
          <select
            id="admin-trend-days"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            type="button"
            aria-label="Refresh dashboard"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {error && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {error} Showing last loaded data.
        </div>
      )}

      {/* Action Alerts Strip */}
      {(analytics.courses.pending > 0 || analytics.moderation.openReports > 0 || analytics.moderation.aiDraftsPending > 0) && (
        <section className="grid gap-3 md:grid-cols-3">
          {analytics.courses.pending > 0 && (
            <Link
              to="/admin/course-approvals"
              className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 text-sm transition hover:bg-amber-50"
            >
              <span className="flex items-center gap-2.5 font-semibold text-amber-900">
                <ClipboardCheck size={18} />
                {analytics.courses.pending} course{analytics.courses.pending === 1 ? "" : "s"} awaiting approval
              </span>
              <ArrowRight size={16} className="text-amber-700" />
            </Link>
          )}
          {analytics.moderation.openReports > 0 && (
            <Link
              to="/admin/reports"
              className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3.5 text-sm transition hover:bg-rose-50"
            >
              <span className="flex items-center gap-2.5 font-semibold text-rose-900">
                <Flag size={18} />
                {analytics.moderation.openReports} open content report{analytics.moderation.openReports === 1 ? "" : "s"}
              </span>
              <ArrowRight size={16} className="text-rose-700" />
            </Link>
          )}
          {analytics.moderation.aiDraftsPending > 0 && (
            <Link
              to="/admin/ai-content"
              className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3.5 text-sm transition hover:bg-indigo-50"
            >
              <span className="flex items-center gap-2.5 font-semibold text-indigo-900">
                <Sparkles size={18} />
                {analytics.moderation.aiDraftsPending} AI draft{analytics.moderation.aiDraftsPending === 1 ? "" : "s"} in review
              </span>
              <ArrowRight size={16} className="text-indigo-700" />
            </Link>
          )}
        </section>
      )}

      {/* 8 Required KPI Cards */}
      <section aria-label="Platform statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          icon={Users}
          title="Total Students"
          value={analytics.users.students}
          detail={`${analytics.users.total.toLocaleString()} total registered accounts`}
          accent="indigo"
        />
        <AdminStatCard
          icon={GraduationCap}
          title="Total Instructors"
          value={analytics.users.instructors}
          detail={`${analytics.users.administrators} administrator(s)`}
          accent="blue"
        />
        <AdminStatCard
          icon={BookOpen}
          title="Total Courses"
          value={analytics.courses.total}
          detail={`${analytics.courses.draft} draft · ${analytics.courses.rejected} rejected · ${analytics.courses.archived} archived`}
          accent="violet"
        />
        <AdminStatCard
          icon={CheckCircle2}
          title="Published Courses"
          value={analytics.courses.published}
          detail={`${analytics.enrollments.total.toLocaleString()} total enrollments`}
          accent="emerald"
        />
        <AdminStatCard
          icon={ClipboardCheck}
          title="Pending Course Approvals"
          value={analytics.courses.pending}
          detail="Awaiting admin review"
          accent="amber"
        />
        <AdminStatCard
          icon={ClipboardList}
          title="Total Quizzes"
          value={analytics.quizzes.totalQuizzes}
          detail={
            analytics.quizzes.averagePercentage === null
              ? "No scored attempts yet"
              : `${analytics.quizzes.averagePercentage}% avg score`
          }
          accent="blue"
        />
        <AdminStatCard
          icon={Activity}
          title="Total Assessments"
          value={analytics.quizzes.totalAttempts}
          detail={
            passRate === null
              ? `${analytics.quizzes.completedAttempts} completed`
              : `${analytics.quizzes.completedAttempts} completed · ${passRate}% pass rate`
          }
          accent="violet"
        />
        <AdminStatCard
          icon={UserCheck}
          title="Active Users"
          value={analytics.users.active}
          detail={`${analytics.users.inactive} inactive · ${analytics.users.suspended} suspended`}
          accent="emerald"
        />
      </section>

      {/* Charts Grid */}
      <section className="grid gap-5 xl:grid-cols-2">
        <AreaTrendChart
          title="Student Registrations"
          subtitle={`Daily new student accounts (last ${days} days)`}
          data={analytics.users.studentTrend}
          color="#4f46e5"
          valueLabel="students"
        />
        <AreaTrendChart
          title="Course Enrollments"
          subtitle={`Daily new enrollments (last ${days} days)`}
          data={analytics.enrollments.trend}
          color="#2563eb"
          valueLabel="enrollments"
        />
        <DonutDistributionChart
          title="Course Category Distribution"
          subtitle="Courses grouped by category"
          items={analytics.courses.categoryDistribution.map((item) => ({
            label: item.category,
            value: item.count,
          }))}
        />
        <ActivityOverlayChart
          title="Platform Activity"
          subtitle="Registrations, enrollments, and quiz submissions combined"
          series={[
            { label: "Users", color: "#4f46e5", data: analytics.users.trend },
            { label: "Enrollments", color: "#10b981", data: analytics.enrollments.trend },
            { label: "Quiz Submissions", color: "#f59e0b", data: analytics.quizzes.trend },
          ]}
        />
      </section>

      {/* Pending Approvals + Recent Registrations */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pending Course Approvals</h2>
              <p className="text-xs text-slate-500">Latest instructor submissions awaiting review</p>
            </div>
            <Link
              to="/admin/course-approvals"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Review all →
            </Link>
          </div>
          {analytics.pendingCourseApprovals.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              All submitted courses have been reviewed.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {analytics.pendingCourseApprovals.map((course) => (
                <li key={course._id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50/70">
                  <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-slate-400">
                        <BookOpen size={16} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{course.title}</p>
                    <p className="truncate text-xs text-slate-500">
                      {course.instructor?.name || "Instructor"} · {course.category}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <AdminStatusBadge status="pending" />
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatRelative(course.review?.submittedAt || course.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Registrations</h2>
              <p className="text-xs text-slate-500">Newest student and instructor accounts</p>
            </div>
            <Link
              to="/admin/students"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage users →
            </Link>
          </div>
          {analytics.recentRegistrations.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No users registered yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {analytics.recentRegistrations.map((user) => (
                <li key={user._id} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {user.profile?.avatar ? (
                        <img src={user.profile.avatar} alt="" className="h-full w-full object-cover" />
                      ) : (
                        user.name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                      {user.role}
                    </span>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(user.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Recent Announcements + Recent Platform Activities */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Announcements</h2>
              <p className="text-xs text-slate-500">Latest course and platform broadcasts</p>
            </div>
            <Link
              to="/admin/announcements"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all →
            </Link>
          </div>
          {analytics.recentAnnouncements.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No announcements yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {analytics.recentAnnouncements.map((item) => (
                <li key={item._id} className="flex items-start justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Megaphone size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {item.targetAudience === "course"
                          ? item.course?.title || "Course announcement"
                          : `Audience: ${item.targetAudience || "everyone"}`}{" "}
                        · {item.instructor?.name || "Admin"}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <AdminStatusBadge status={item.status} />
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatRelative(item.publishedAt || item.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Platform Activities</h2>
              <p className="text-xs text-slate-500">Live feed of platform events</p>
            </div>
          </div>
          {analytics.recentActivities.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No recent activities.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {analytics.recentActivities.map((activity) => (
                <li key={activity.id} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                    <p className="truncate text-xs text-slate-500">{activity.detail}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {formatRelative(activity.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Top Enrolled Courses */}
      <BarComparisonChart
        title="Most Enrolled Courses"
        subtitle="Top 10 courses by active and completed enrollments"
        data={analytics.courses.mostEnrolled.map((c) => ({
          label: c.title,
          value: c.enrollments,
        }))}
        color="#4f46e5"
        valueLabel="enrollments"
      />
    </div>
  );
}
