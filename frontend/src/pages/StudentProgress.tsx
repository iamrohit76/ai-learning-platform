import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  AreaTrendChart,
  BarComparisonChart,
} from "../components/admin/AdminCharts";
import {
  getLearningHistory,
  getProgressDashboard,
  type LearningHistoryItem,
  type LearningHistoryPage,
  type ProgressDashboard,
} from "../services/progress.service";
import {
  getStudentAIAnalytics,
  type StudentAIAnalytics,
} from "../services/aiAnalytics.service";
import {
  getAchievementCatalog,
  getGamificationProfile,
  type GamificationProfile,
  type StudentAchievement,
} from "../services/studentPortal.service";

type PageData = {
  dashboard: ProgressDashboard;
  analytics: StudentAIAnalytics | null;
  gamification: GamificationProfile | null;
  achievements: StudentAchievement[] | null;
  warning: string;
};

export default function StudentProgress() {
  const [data, setData] = useState<PageData | null>(null);
  const [history, setHistory] = useState<LearningHistoryPage | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [dashboardResult, analyticsResult, gamificationResult, achievementsResult] =
      await Promise.allSettled([
        getProgressDashboard(),
        getStudentAIAnalytics(),
        getGamificationProfile(),
        getAchievementCatalog(),
      ]);

    if (dashboardResult.status === "rejected") {
      const reason = dashboardResult.reason as {
        response?: { data?: { message?: string } };
      };
      setError(
        reason.response?.data?.message ||
          "Course progress could not be loaded. Please try again."
      );
      setLoading(false);
      return;
    }

    setData({
      dashboard: dashboardResult.value,
      analytics:
        analyticsResult.status === "fulfilled" ? analyticsResult.value : null,
      gamification:
        gamificationResult.status === "fulfilled"
          ? gamificationResult.value
          : null,
      achievements:
        achievementsResult.status === "fulfilled"
          ? achievementsResult.value
          : null,
      warning: [analyticsResult, gamificationResult, achievementsResult].some(
        (result) => result.status === "rejected"
      )
        ? "Some quiz or gamification details are temporarily unavailable."
        : "",
    });
    setLoading(false);
  }, []);

  const loadHistory = useCallback(async (page: number) => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      setHistory(await getLearningHistory(page, 10));
    } catch (reason) {
      const response = reason as {
        response?: { data?: { message?: string } };
      };
      setHistoryError(
        response.response?.data?.message ||
          "Learning history could not be loaded."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    const request = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(request);
  }, [load]);

  useEffect(() => {
    const request = window.setTimeout(
      () => void loadHistory(historyPage),
      0
    );
    return () => window.clearTimeout(request);
  }, [historyPage, loadHistory]);

  if (loading && !data) {
    return (
      <main className="mx-auto max-w-7xl">
        <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500">
          <LoaderCircle size={30} className="animate-spin text-indigo-600" />
          <p className="mt-4 text-sm">Loading your progress…</p>
        </div>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="mx-auto max-w-3xl">
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-2 font-semibold text-amber-900">
            <AlertCircle size={19} />
            Progress unavailable
          </div>
          <p role="alert" className="mt-2 text-sm text-amber-800">
            {error}
          </p>
          <button
            onClick={() => void load()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <RefreshCw size={16} />
            Retry
          </button>
        </section>
      </main>
    );
  }

  if (!data) return null;

  const { dashboard } = data;
  const achievements = data.achievements ?? [];
  const unlockedAchievements = achievements.filter((item) => item.isUnlocked);
  const quiz = data.analytics?.quizAnalytics;

  return (
    <main className="mx-auto max-w-7xl space-y-7">
      <header>
        <p className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
          <TrendingUp size={16} />
          Student progress
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Progress &amp; Performance
        </h1>
        <p className="mt-2 text-slate-600">
          See your course completion, recent learning activity, and quiz
          performance.
        </p>
      </header>

      {data.warning && (
        <div
          role="status"
          className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          <AlertCircle size={18} className="shrink-0" />
          {data.warning}
        </div>
      )}

      <section
        aria-label="Learning summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Metric
          icon={BookOpen}
          label="Enrolled courses"
          value={dashboard.summary.enrolledCourses}
        />
        <Metric
          icon={CheckCircle2}
          label="Completed courses"
          value={dashboard.summary.completedCourses}
        />
        <Metric
          icon={Award}
          label="Lessons completed"
          value={`${dashboard.summary.completedLessons} / ${dashboard.summary.totalLessons}`}
        />
        <Metric
          icon={TrendingUp}
          label="Overall progress"
          value={`${dashboard.summary.overallProgress}%`}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Metric
          icon={BookOpen}
          label="In-progress courses"
          value={dashboard.summary.inProgressCourses}
        />
        <Metric
          icon={Clock3}
          label="Learning streak"
          value={`${data.gamification?.currentStreak ?? dashboard.summary.currentStreak} days`}
        />
        <Metric
          icon={Award}
          label="Total XP"
          value={data.gamification?.totalXP ?? "—"}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <AreaTrendChart
          title="Weekly learning activity"
          subtitle="Published lessons with a recorded access in the last seven days"
          data={dashboard.weeklyActivity}
          color="#6366f1"
          valueLabel="lessons accessed"
        />
        <AreaTrendChart
          title="Completed lessons"
          subtitle="Lessons completed per day over the last two weeks"
          data={dashboard.completedLessonsTrend}
          color="#4f46e5"
          valueLabel="lessons completed"
        />
      </section>

      <BarComparisonChart
        title="Course progress"
        subtitle="Completion percentage for each current enrollment"
        data={dashboard.courses.map(({ enrollment, progress }) => ({
          label: enrollment.course.title,
          value: progress.percentage,
        }))}
        color="#6366f1"
        valueLabel="%"
      />

      <section aria-labelledby="course-progress-heading">
        <div className="mb-4">
          <h2
            id="course-progress-heading"
            className="text-xl font-bold text-slate-900"
          >
            Course progress
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Progress is calculated from each course’s currently published
            lessons.
          </p>
        </div>
        {dashboard.courses.length === 0 ? (
          <Empty text="No active or completed course enrollments were found." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {dashboard.courses.map(({ enrollment, progress, lastAccessedLesson, lastAccessedAt }) => {
              const { course } = enrollment;
              return (
                <article
                  key={enrollment._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start gap-4">
                    {course.thumbnail ? (
                      <img
                        src={course.thumbnail}
                        alt=""
                        className="h-16 w-20 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <BookOpen size={24} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-bold text-slate-900">
                          {course.title}
                        </h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                          {enrollment.status === "active"
                            ? "In progress"
                            : enrollment.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {progress.completedLessons} of {progress.totalLessons}{" "}
                        published lessons complete
                      </p>
                      <p className="mt-1 text-xs font-medium text-indigo-700">
                        {progress.completedModules} of {progress.totalModules} modules complete · {progress.remainingLessons} lessons pending
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-600">
                      Completion
                    </span>
                    <span className="font-bold text-indigo-700">
                      {progress.percentage}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                  {lastAccessedLesson && lastAccessedAt && (
                    <p className="mt-3 truncate text-xs text-slate-500">
                      Last accessed: {lastAccessedLesson.title} ·{" "}
                      {dateLabel(lastAccessedAt)}
                    </p>
                  )}
                  <Link
                    to={`/student/learn/${course._id}`}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                  >
                    Continue learning
                    <ArrowRight size={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        aria-labelledby="learning-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="learning-history-heading"
              className="font-bold text-slate-900"
            >
              Learning activity
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest recorded access and completion details for your lessons.
            </p>
          </div>
          {history?.pagination.total ? (
            <span className="text-sm text-slate-500">
              {history.pagination.total} lesson records
            </span>
          ) : null}
        </div>
        {historyError && (
          <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            {historyError}
          </p>
        )}
        {historyLoading ? (
          <p className="py-5 text-sm text-slate-500">Loading activity…</p>
        ) : history?.items.length ? (
          <>
            <div className="divide-y divide-slate-100">
              {history.items.map((item) => (
                <HistoryRow key={item._id} item={item} />
              ))}
            </div>
            {history.pagination.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  Page {historyPage} of {history.pagination.totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={historyPage <= 1}
                    onClick={() => setHistoryPage((page) => page - 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 disabled:opacity-40"
                  >
                    Newer
                  </button>
                  <button
                    type="button"
                    disabled={historyPage >= history.pagination.totalPages}
                    onClick={() => setHistoryPage((page) => page + 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 disabled:opacity-40"
                  >
                    Older
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="py-5 text-sm text-slate-500">
            No lesson activity has been recorded yet.
          </p>
        )}
      </section>

      <section aria-labelledby="quiz-summary-heading">
        <div className="mb-4">
          <h2
            id="quiz-summary-heading"
            className="text-xl font-bold text-slate-900"
          >
            Quiz performance
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Attempt totals and scores from your student analytics.
          </p>
        </div>
        {quiz ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Metric icon={CheckCircle2} label="Quiz attempts" value={quiz.totalAttempts} />
              <Metric icon={TrendingUp} label="Average score" value={`${quiz.averagePercentage}%`} />
              <Metric icon={Award} label="Passed attempts" value={quiz.passedAttempts} />
            </div>
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Recent scores</h3>
              {quiz.recentPerformance.length ? (
                <div className="mt-4 space-y-4">
                  {quiz.recentPerformance.slice(0, 6).map((item, index) => (
                    <div key={item.attemptId || `${item.quizTitle}-${index}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <p className="font-semibold text-slate-800">{item.quizTitle}</p>
                          <p className="text-xs text-slate-500">{item.courseTitle}</p>
                        </div>
                        <span className="font-bold text-slate-800">
                          {item.percentage}%{" "}
                          <span className="font-normal text-slate-500">
                            ({item.obtainedMarks}/{item.totalMarks})
                          </span>
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.isPassed ? "bg-emerald-500" : "bg-amber-500"}`}
                          style={{ width: `${clamp(item.percentage)}%` }}
                        />
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Clock3 size={12} />
                        {dateLabel(item.submittedAt)} ·{" "}
                        {item.status === "expired"
                          ? "Expired"
                          : item.isPassed
                            ? "Passed"
                            : "Not passed"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">
                  No quiz attempts are available yet.
                </p>
              )}
            </div>
          </>
        ) : (
          <Empty text="Quiz analytics are unavailable right now. Course progress above is still available." />
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Achievements</h2>
            <p className="mt-2 text-sm text-slate-600">
              {data.achievements
                ? `${unlockedAchievements.length} of ${achievements.length} available milestones unlocked.`
                : "Achievement details are temporarily unavailable."}
            </p>
          </div>
          <Link
            to="/student/achievements"
            className="shrink-0 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
          >
            View all
          </Link>
        </div>
        {unlockedAchievements.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {unlockedAchievements.slice(0, 5).map((achievement) => (
              <span
                key={achievement._id}
                className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"
              >
                {achievement.name}
              </span>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Icon size={20} />
      </div>
      <p className="mt-4 text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </article>
  );
}

function HistoryRow({ item }: { item: LearningHistoryItem }) {
  return (
    <article className="flex flex-wrap items-start justify-between gap-3 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`mt-0.5 rounded-lg p-2 ${
            item.isCompleted
              ? "bg-emerald-50 text-emerald-600"
              : "bg-indigo-50 text-indigo-600"
          }`}
        >
          {item.isCompleted ? <CheckCircle2 size={17} /> : <BookOpen size={17} />}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {item.lesson?.title || "Lesson"}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {item.course?.title || "Course"}
            {item.module?.title ? ` · ${item.module.title}` : ""}
          </p>
        </div>
      </div>
      <div className="text-right text-xs text-slate-500">
        <p>
          {item.isCompleted && item.completedAt
            ? `Completed ${dateLabel(item.completedAt)}`
            : "Not completed"}
        </p>
        <p className="mt-1">Last accessed {dateLabel(item.lastAccessedAt)}</p>
      </div>
    </article>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}

function clamp(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

function dateLabel(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString();
}
