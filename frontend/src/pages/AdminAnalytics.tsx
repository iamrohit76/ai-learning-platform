import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BarChart3, RefreshCw } from "lucide-react";
import {
  ActivityOverlayChart,
  AreaTrendChart,
  BarComparisonChart,
  DonutDistributionChart,
} from "../components/admin/AdminCharts";
import { AdminChartSkeleton, AdminKpiSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatCard from "../components/admin/AdminStatCard";
import { getPlatformAnalytics, type PlatformAnalytics } from "../services/adminAnalytics.service";
import { Award, BookOpen, CheckCircle2, Users } from "lucide-react";

export default function AdminAnalytics() {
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
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Analytics could not be loaded.");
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
        <AdminKpiSkeleton count={5} />
        <div className="grid gap-5 xl:grid-cols-2">
          <AdminChartSkeleton />
          <AdminChartSkeleton />
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <p className="flex items-center gap-2 font-semibold text-amber-900">
          <AlertCircle size={18} /> {error}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  if (!analytics) return null;

  const passRate = analytics.quizzes.completedAttempts
    ? Math.round((analytics.quizzes.passedAttempts / analytics.quizzes.completedAttempts) * 100)
    : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <BarChart3 size={15} /> Insights & Reports
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Platform Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Detailed growth trends, course performance, and assessment outcomes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Analytics range"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={180}>Last 180 days</option>
            <option value={365}>Last 1 year</option>
          </select>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50"
            aria-label="Refresh analytics"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <AdminStatCard
          icon={Users}
          title="Enrollment Completion"
          value={analytics.progress.completionRate === null
            ? "—"
            : `${analytics.progress.completionRate}%`}
          detail={`${analytics.enrollments.completed} completed of ${analytics.enrollments.active + analytics.enrollments.completed} active or completed enrollments`}
          accent="emerald"
        />
        <AdminStatCard
          icon={Users}
          title="Active Learners"
          value={analytics.progress.activeLearners}
          detail="Students with lesson activity in the last 7 days"
          accent="blue"
        />
        <AdminStatCard
          icon={BookOpen}
          title="Published Ratio"
          value={
            analytics.courses.total > 0
              ? `${Math.round((analytics.courses.published / analytics.courses.total) * 100)}%`
              : "—"
          }
          detail={`${analytics.courses.published} published courses`}
          accent="indigo"
        />
        <AdminStatCard
          icon={Award}
          title="Assessment Pass Rate"
          value={passRate === null ? "—" : `${passRate}%`}
          detail={`${analytics.quizzes.passedAttempts} passed / ${analytics.quizzes.failedAttempts} failed`}
          accent="blue"
        />
        <AdminStatCard
          icon={CheckCircle2}
          title="Completed Lesson Records"
          value={analytics.progress.completedRecords}
          detail="Recorded lesson completions across the platform"
          accent="violet"
        />
      </section>

      <ActivityOverlayChart
        title="Platform Activity Overview"
        subtitle={`Daily registrations, course creations, enrollments, and quiz submissions (${days} days)`}
        series={[
          { label: "Registrations", color: "#4f46e5", data: analytics.users.trend },
          { label: "Courses", color: "#7c3aed", data: analytics.courses.trend },
          { label: "Enrollments", color: "#10b981", data: analytics.enrollments.trend },
          { label: "Assessments", color: "#f59e0b", data: analytics.quizzes.trend },
          { label: "Lesson activity", color: "#ec4899", data: analytics.progress.learningActivityTrend },
        ]}
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <AreaTrendChart
          title="Student Growth"
          subtitle="Daily new student registrations"
          data={analytics.users.studentTrend}
          color="#4f46e5"
          valueLabel="students"
        />
        <AreaTrendChart
          title="Assessment Submissions"
          subtitle="Daily completed quiz submissions"
          data={analytics.quizzes.trend}
          color="#f59e0b"
          valueLabel="submissions"
        />
        <AreaTrendChart
          title="Lesson Activity"
          subtitle="Daily latest-access records for lessons"
          data={analytics.progress.learningActivityTrend}
          color="#ec4899"
          valueLabel="lessons"
        />
        <DonutDistributionChart
          title="Course Status Breakdown"
          subtitle="Lifecycle status of all platform courses"
          items={[
            { label: "Published", value: analytics.courses.published, color: "#10b981" },
            { label: "Pending Review", value: analytics.courses.pending, color: "#f59e0b" },
            { label: "Draft", value: analytics.courses.draft, color: "#94a3b8" },
            { label: "Rejected", value: analytics.courses.rejected, color: "#ef4444" },
            { label: "Archived", value: analytics.courses.archived, color: "#475569" },
          ]}
        />
        <DonutDistributionChart
          title="Quiz Assessment Outcomes"
          subtitle="Evaluated and expired attempts"
          items={[
            { label: "Passed", value: analytics.quizzes.passedAttempts, color: "#10b981" },
            { label: "Failed", value: analytics.quizzes.failedAttempts, color: "#ef4444" },
          ]}
        />
        <DonutDistributionChart
          title="Account Status Breakdown"
          subtitle="All platform accounts"
          items={[
            { label: "Active", value: analytics.users.active, color: "#10b981" },
            { label: "Inactive", value: analytics.users.inactive, color: "#94a3b8" },
            { label: "Suspended", value: analytics.users.suspended, color: "#ef4444" },
          ]}
        />
        <DonutDistributionChart
          title="User Role Distribution"
          subtitle="Students, instructors, and admins"
          items={[
            { label: "Students", value: analytics.users.students, color: "#4f46e5" },
            { label: "Instructors", value: analytics.users.instructors, color: "#2563eb" },
            { label: "Administrators", value: analytics.users.administrators, color: "#7c3aed" },
          ]}
        />
      </div>

      <BarComparisonChart
        title="Category Distribution"
        subtitle="Number of courses per category"
        data={analytics.courses.categoryDistribution.map((c) => ({
          label: `${c.category} (${c.published} published)`,
          value: c.count,
        }))}
        color="#7c3aed"
        valueLabel="courses"
      />
      <BarComparisonChart
        title="Most Enrolled Courses"
        subtitle="Course popularity from active and completed enrollment records"
        data={analytics.courses.mostEnrolled.map((course) => ({
          label: course.title,
          value: course.enrollments,
        }))}
        color="#4f46e5"
        valueLabel="enrollments"
      />
    </div>
  );
}
