import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  GraduationCap,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { LearningRhythmPoint } from "../components/dashboard/LearningRhythmChart";
import StudentMetricCard from "../components/dashboard/StudentMetricCard";
import StudentMilestones from "../components/dashboard/StudentMilestones";
import UpcomingAssessments from "../components/dashboard/UpcomingAssessments";
import {
  getProgressDashboard,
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
import {
  getStudentQuizzes,
  getStudentQuizHistory,
  type StudentQuiz,
  type StudentQuizHistoryItem,
} from "../services/studentQuiz.service";

const LearningRhythmChart = lazy(() => import("../components/dashboard/LearningRhythmChart"));

type ProgressCourse = ProgressDashboard["courses"][number];

function readStudentName() {
  try {
    const user = JSON.parse(sessionStorage.getItem("user") || "{}") as { name?: string };
    return user.name?.trim() || "Learner";
  } catch {
    return "Learner";
  }
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function getRecentCourse(courses: ProgressCourse[]): ProgressCourse | null {
  return [...courses].sort((left, right) => {
    const leftActive = left.enrollment.status === "active" ? 1 : 0;
    const rightActive = right.enrollment.status === "active" ? 1 : 0;
    if (leftActive !== rightActive) return rightActive - leftActive;
    return new Date(right.lastAccessedAt || right.enrollment.enrolledAt).getTime()
      - new Date(left.lastAccessedAt || left.enrollment.enrolledAt).getTime();
  })[0] ?? null;
}

function buildActivityData(progress: ProgressDashboard | null): LearningRhythmPoint[] {
  if (!progress) return [];
  const visibleDates = new Set(progress.weeklyActivity.map((point) => point.date));
  const completedByDate = new Map(
    progress.completedLessonsTrend
      .filter((point) => visibleDates.has(point.date))
      .map((point) => [point.date, point.count])
  );

  return progress.weeklyActivity.map((point) => ({
    date: point.date,
    day: new Date(`${point.date}T00:00:00Z`).toLocaleDateString(undefined, {
      weekday: "short",
      timeZone: "UTC",
    }),
    accessed: point.count,
    completed: completedByDate.get(point.date) ?? 0,
  }));
}

function LoadingPanel() {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500">
      <LoaderCircle size={28} className="animate-spin text-indigo-600" />
      <p className="mt-3 text-sm">Loading your learning dashboard…</p>
    </div>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState<ProgressDashboard | null>(null);
  const [analytics, setAnalytics] = useState<StudentAIAnalytics | null>(null);
  const [gamification, setGamification] = useState<GamificationProfile | null>(null);
  const [achievements, setAchievements] = useState<StudentAchievement[] | null>(null);
  const [quizzes, setQuizzes] = useState<StudentQuiz[] | null>(null);
  const [quizHistory, setQuizHistory] = useState<StudentQuizHistoryItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [optionalError, setOptionalError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      setOptionalError("");

      const [
        progressResult,
        analyticsResult,
        gamificationResult,
        achievementsResult,
        quizzesResult,
        historyResult,
      ] = await Promise.allSettled([
        getProgressDashboard(),
        getStudentAIAnalytics(),
        getGamificationProfile(),
        getAchievementCatalog(),
        getStudentQuizzes(1, 20),
        getStudentQuizHistory(1, 3),
      ]);

      if (!active) return;

      if (progressResult.status === "fulfilled") {
        setDashboard(progressResult.value);
      } else {
        setError(getErrorMessage(progressResult.reason, "Your course progress could not be loaded."));
      }

      setAnalytics(analyticsResult.status === "fulfilled" ? analyticsResult.value : null);
      setGamification(gamificationResult.status === "fulfilled" ? gamificationResult.value : null);
      setAchievements(achievementsResult.status === "fulfilled" ? achievementsResult.value : null);
      setQuizzes(quizzesResult.status === "fulfilled" ? quizzesResult.value.data.quizzes : null);
      setQuizHistory(historyResult.status === "fulfilled" ? historyResult.value.data.attempts : null);

      const optionalResults = [
        analyticsResult,
        gamificationResult,
        achievementsResult,
        quizzesResult,
        historyResult,
      ];
      if (optionalResults.some((result) => result.status === "rejected")) {
        setOptionalError("Some quiz, AI, or milestone details are temporarily unavailable.");
      }
      setLoading(false);
    };

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const studentName = readStudentName();
  const featuredCourse = useMemo(
    () => getRecentCourse(dashboard?.courses ?? []),
    [dashboard]
  );
  const activityData = useMemo(() => buildActivityData(dashboard), [dashboard]);
  const weeklyAccesses = activityData.reduce((sum, point) => sum + point.accessed, 0);
  const weeklyCompletions = activityData.reduce((sum, point) => sum + point.completed, 0);
  const scoreTrend = useMemo(
    () => [...(analytics?.quizAnalytics.recentPerformance ?? [])]
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
      .map((attempt) => attempt.percentage),
    [analytics]
  );

  if (loading && !dashboard && !error) return <LoadingPanel />;
  if (error && !dashboard) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-900"><AlertCircle size={18}/>Dashboard unavailable</div>
        <p role="alert" className="mt-2 text-sm leading-6 text-amber-800">{error}</p>
        <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">
          <RefreshCw size={16}/>Try again
        </button>
      </section>
    );
  }

  const summary = dashboard?.summary;
  const latestLesson = featuredCourse?.lastAccessedLesson ?? featuredCourse?.progress.lastAccessedLesson ?? null;
  const courseId = featuredCourse?.enrollment.course._id;
  const continuePath = courseId
    ? `/student/learn/${courseId}${latestLesson?._id ? `/${latestLesson._id}` : ""}`
    : "/student/courses";
  const instructor = featuredCourse?.enrollment.course.instructor;
  const instructorName = typeof instructor === "object" && instructor ? instructor.name : null;
  const weakTopic = analytics?.topicAnalytics.weakTopics[0];
  const quizRecommendation = weakTopic
    ? `Your recent quiz results suggest a little more practice with ${weakTopic.topic} (${weakTopic.accuracy}% accuracy).`
    : analytics?.aiRecommendations;
  const streak = gamification?.currentStreak ?? summary?.currentStreak;
  const xp = gamification?.totalXP;
  const recentCourseTitle = featuredCourse?.enrollment.course.title;

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 sm:space-y-6">
      {(error || optionalError) && (
        <div role={error ? "alert" : "status"} className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          <AlertCircle size={16} className="mt-0.5 shrink-0"/>
          <span>{error || optionalError}</span>
          <button type="button" aria-label="Refresh dashboard data" onClick={() => setRefreshKey((key) => key + 1)} className="ml-auto inline-flex shrink-0 items-center gap-1 font-semibold hover:text-amber-950"><RefreshCw size={13}/>Refresh</button>
        </div>
      )}

      <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 px-5 py-6 text-white shadow-[0_14px_36px_rgba(55,86,210,0.2)] sm:px-7 sm:py-7 lg:px-8">
        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-16 -top-28 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl"/>
          <div className="absolute -bottom-40 right-[27%] h-72 w-72 rounded-full bg-indigo-950/15 blur-3xl"/>
          <svg viewBox="0 0 450 220" className="absolute -right-2 top-0 hidden h-full w-[48%] opacity-20 lg:block" fill="none">
            <path d="M20 168 95 91l72 43 87-88 72 41 94-55M95 91l20 103 52-60 32 76 55-164 47 128 63-87 9 109" stroke="white" strokeWidth="1.2"/>
            {[20, 95, 167, 254, 326, 420, 115, 199, 281, 344, 353].map((x, index) => (
              <circle key={`${x}-${index}`} cx={x} cy={[168, 91, 134, 46, 87, 32, 194, 210, 174, 87, 196][index]} r={index % 3 === 0 ? 4 : 2.5} fill="white"/>
            ))}
          </svg>
        </div>

        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-indigo-50 backdrop-blur">
              <Sparkles size={13}/> YOUR LEARNING SPACE
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {studentName}! <span aria-hidden="true">👋</span>
            </h1>
            <p className="mt-2 max-w-xl text-xs leading-6 text-blue-50 sm:text-sm">
              {summary
                ? `You have completed ${summary.completedLessons} of ${summary.totalLessons} lessons across ${summary.enrolledCourses} enrolled ${summary.enrolledCourses === 1 ? "course" : "courses"}. Keep building your skills, one lesson at a time.`
                : "Your personalized learning journey is ready. Pick up where you left off and keep building your skills."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
                <Flame size={14} className="text-amber-200"/>
                {streak === undefined ? "Streak unavailable" : `${streak}-day learning streak`}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
                <Award size={14} className="text-cyan-100"/>
                {xp === undefined ? "XP unavailable" : `${xp.toLocaleString()} XP`}
              </span>
            </div>
          </div>

          <div className="relative flex flex-col gap-2.5 sm:flex-row xl:min-w-[350px] xl:flex-col">
            {featuredCourse ? (
              <Link to={continuePath} className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/30 bg-white px-4 py-3 text-left text-slate-800 shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl xl:min-w-[330px]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><BookOpen size={19}/></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-medium text-slate-500">Continue learning</span>
                  <span className="mt-0.5 block truncate text-xs font-bold">{recentCourseTitle}</span>
                </span>
                <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700">{featuredCourse.progress.percentage}%</span>
                <ChevronRight size={16} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"/>
              </Link>
            ) : (
              <Link to="/student/courses" className="inline-flex min-h-[66px] items-center gap-3 rounded-xl border border-white/30 bg-white px-4 py-3 text-sm font-semibold text-indigo-700 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl">
                <BookOpen size={18}/>Explore courses<ArrowRight size={16}/>
              </Link>
            )}
            <Link to="/student/ai-assistant" className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20">
              <Sparkles size={16}/>Ask AI Assistant<ArrowRight size={14}/>
            </Link>
            <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-12 hidden h-16 w-16 rotate-12 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-white/90 shadow-lg backdrop-blur lg:flex xl:-right-12 xl:-top-10">
              <BookOpen size={28}/>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Learning summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StudentMetricCard
          label="Enrolled courses"
          value={summary?.enrolledCourses ?? "—"}
          detail={summary ? `${summary.inProgressCourses} in progress · ${summary.completedCourses} completed` : "Your active and completed courses"}
          icon={BookOpen}
          tone="indigo"
          loading={loading && !dashboard}
        />
        <StudentMetricCard
          label="Completed lessons"
          value={summary ? `${summary.completedLessons} / ${summary.totalLessons}` : "—"}
          detail={summary ? `${Math.max(0, summary.totalLessons - summary.completedLessons)} lessons remaining · ${weeklyCompletions} this week` : "Lessons completed across your courses"}
          icon={CheckCircle2}
          tone="emerald"
          loading={loading && !dashboard}
        />
        <StudentMetricCard
          label="Average quiz score"
          value={analytics?.quizAnalytics.totalAttempts ? `${analytics.quizAnalytics.averagePercentage}%` : "—"}
          detail={analytics?.quizAnalytics.totalAttempts ? `${analytics.quizAnalytics.totalAttempts} graded ${analytics.quizAnalytics.totalAttempts === 1 ? "attempt" : "attempts"}` : "Complete a quiz to see your score"}
          icon={Award}
          tone="amber"
          trend={scoreTrend}
          loading={loading && !analytics && !dashboard}
        />
        <StudentMetricCard
          label="Lessons opened this week"
          value={dashboard ? weeklyAccesses : "—"}
          detail={weeklyAccesses ? "Recorded lesson activity · last 7 days" : "No recent lesson activity recorded"}
          icon={Clock3}
          tone="cyan"
          loading={loading && !dashboard}
        />
      </section>

      {summary && <section aria-label="Overall learning progress" className="flex flex-wrap items-center gap-4 rounded-2xl border border-indigo-100 bg-white px-5 py-4 shadow-sm">
        <Link to="/student/progress" className="text-sm font-semibold text-slate-800 hover:text-indigo-700">Overall learning progress</Link>
        <progress aria-label="Course completion across all lessons" max={100} value={summary.overallProgress} className="h-2 min-w-24 flex-1 overflow-hidden rounded-full accent-indigo-600"/>
        <strong className="text-sm text-indigo-700">{summary.overallProgress}%</strong>
        <Link to="/student/certificates" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-700"><Award size={17}/>My Certificates</Link>
      </section>}
      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.9fr)]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-600"><TrendingUp size={13}/>Your learning progress</p>
                <h2 className="mt-2 text-lg font-bold tracking-tight text-slate-900">Pick up where you left off</h2>
              </div>
              <Link to="/student/my-courses" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">All courses<ArrowRight size={14}/></Link>
            </div>

            {loading && !dashboard ? (
              <div className="mt-5 h-44 animate-pulse rounded-xl bg-slate-100"/>
            ) : featuredCourse && courseId ? (
              <div className="mt-5 rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50/80 to-white p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-100 to-cyan-50 text-indigo-700 ring-1 ring-indigo-100"><GraduationCap size={22}/></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {featuredCourse.enrollment.course.category && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-semibold text-indigo-700">{featuredCourse.enrollment.course.category}</span>}
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold capitalize text-emerald-700">{featuredCourse.enrollment.status}</span>
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-5 text-slate-900 sm:text-base">{featuredCourse.enrollment.course.title}</h3>
                    <p className="mt-1 text-[11px] text-slate-500">{instructorName ? `Instructor ${instructorName}` : "Your enrolled course"}</p>
                  </div>
                  <span className="shrink-0 text-base font-bold text-indigo-700">{featuredCourse.progress.percentage}%</span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="min-w-0 truncate font-semibold text-slate-700">
                    {latestLesson?.module?.title ? `Currently in: ${latestLesson.module.title}` : "Course completion"}
                  </span>
                  <span className="shrink-0 text-slate-500">{featuredCourse.progress.completedLessons}/{featuredCourse.progress.totalLessons} lessons</span>
                </div>
                <div
                  className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label={`${featuredCourse.enrollment.course.title} completion`}
                  aria-valuenow={featuredCourse.progress.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-400 transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, featuredCourse.progress.percentage))}%` }}/>
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-1 text-[10px] text-slate-500">
                  <span>{featuredCourse.progress.completedLessons} lessons completed</span>
                  <span>{featuredCourse.progress.remainingLessons} remaining</span>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-slate-500">Resume at</p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">{latestLesson?.title || "Start your first lesson"}</p>
                    {latestLesson?.duration ? <p className="mt-0.5 text-[10px] text-slate-500">{latestLesson.duration} min lesson</p> : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={continuePath} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-md"><BookOpen size={14}/>Resume learning</Link>
                    <Link to={`${continuePath}?summary=1`} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-[11px] font-semibold text-indigo-700 transition hover:-translate-y-0.5 hover:bg-indigo-50"><Sparkles size={14}/>Generate AI Summary</Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-10 text-center">
                <BookOpen size={24} className="mx-auto text-indigo-400"/>
                <p className="mt-3 text-sm font-semibold text-slate-800">Your next chapter starts here</p>
                <p className="mt-1 text-xs text-slate-500">Explore the course catalog and enroll to see your learning progress.</p>
                <Link to="/student/courses" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700">Explore courses<ArrowRight size={14}/></Link>
              </div>
            )}
          </section>

          {dashboard ? (
            <Suspense fallback={<div className="h-[320px] animate-pulse rounded-2xl border border-slate-200 bg-white" aria-label="Loading activity chart"/>}>
              <LearningRhythmChart data={activityData}/>
            </Suspense>
          ) : (
            <div className="h-[320px] animate-pulse rounded-2xl border border-slate-200 bg-white"/>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <section className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] sm:p-6">
            <div aria-hidden="true" className="absolute -right-10 -top-14 h-36 w-36 rounded-full bg-cyan-200/30 blur-2xl"/>
            <div className="relative">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100"><Sparkles size={18}/></span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">AI learning insights</h2>
                  <p className="text-[10px] text-slate-500">Recommendations from your activity</p>
                </div>
              </div>
              {loading && !analytics ? (
                <div className="mt-4 h-20 animate-pulse rounded-xl bg-white/80"/>
              ) : quizRecommendation ? (
                <div className="mt-4 rounded-xl border border-cyan-100 bg-white/80 p-3.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-cyan-800"><Target size={13}/>Suggested focus</p>
                  <p className="mt-1.5 text-xs leading-5 text-slate-700">{quizRecommendation}</p>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-cyan-100 bg-white/80 p-3.5">
                  <p className="text-xs font-semibold text-slate-800">Personalized guidance is on the way</p>
                  <p className="mt-1 text-[11px] leading-5 text-slate-600">Complete an assessment to unlock topic recommendations based on your results.</p>
                </div>
              )}
              <Link to="/student/ai-assistant" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 transition hover:gap-2.5 hover:text-indigo-900">Practice with your AI assistant<ArrowRight size={14}/></Link>
            </div>
          </section>

          <UpcomingAssessments quizzes={quizzes} history={quizHistory} loading={loading}/>
          {!!dashboard?.recentActivity.length && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Recent learning activity</h2>
            <ul className="mt-2 divide-y divide-slate-100">
              {dashboard.recentActivity.slice(0,3).map(item => <li key={item.id} className="py-3">
                <Link to={`/student/courses/${item.courseId}`} className="block truncate text-sm font-semibold text-indigo-700">{item.lessonTitle}</Link>
                <p className="mt-1 truncate text-xs text-slate-600">{item.courseTitle}</p>
                <p className="mt-1 text-xs text-slate-500">{item.type === "lesson_completed" ? "Completed" : "Opened"} · {new Date(item.timestamp).toLocaleString()}</p>
              </li>)}
            </ul>
          </section>}
          <StudentMilestones
            gamification={gamification}
            achievements={achievements}
            loading={loading}
          />
        </aside>
      </div>
    </div>
  );
}
