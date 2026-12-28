import { useCallback, useEffect, useState } from "react";
import { Activity, AlertCircle, Award, BookOpenCheck, CheckCircle2, CircleX, LoaderCircle, RefreshCw, Sparkles, Target, TrendingUp } from "lucide-react";
import { getStudentAIAnalytics, type StudentAIAnalytics } from "../services/aiAnalytics.service";

export default function AIAnalytics() {
  const [analytics, setAnalytics] = useState<StudentAIAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAnalytics(await getStudentAIAnalytics());
    } catch (reason) {
      const response = reason as { response?: { status?: number; data?: { message?: string } } };
      const status = response.response?.status;
      setError(status === 401 ? "Your session has expired. Sign in again to view analytics." : status === 403 ? "You do not have permission to view student analytics." : response.response?.data?.message || "Analytics could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const request = window.setTimeout(() => void loadAnalytics(), 0);
    return () => window.clearTimeout(request);
  }, [loadAnalytics]);

  if (loading) return <main className="mx-auto max-w-7xl"><div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500"><LoaderCircle size={30} className="animate-spin text-indigo-600"/><p className="mt-4 text-sm">Loading your learning analytics…</p></div></main>;

  if (error || !analytics) return <main className="mx-auto max-w-3xl"><section className="rounded-2xl border border-amber-200 bg-amber-50 p-6"><div className="flex items-center gap-2 font-semibold text-amber-900"><AlertCircle size={19}/>Analytics unavailable</div><p role="alert" className="mt-2 text-sm text-amber-800">{error || "No analytics data was returned."}</p><button onClick={() => void loadAnalytics()} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={16}/>Retry</button></section></main>;

  const { quizAnalytics, topicAnalytics, courseAnalytics, aiRecommendations } = analytics;
  const weakTopicNames = new Set(topicAnalytics.weakTopics.map((topic) => topic.topic));

  return <main className="mx-auto max-w-7xl space-y-7">
    <header><p className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Activity size={16}/>Student insights</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">AI Performance Analytics</h1><p className="mt-2 text-slate-600">Review quiz outcomes, topic strengths and course progress using your learning activity.</p></header>

    <section aria-labelledby="quiz-performance-heading"><div className="mb-4"><h2 id="quiz-performance-heading" className="text-xl font-bold text-slate-900">Quiz performance</h2><p className="mt-1 text-sm text-slate-500">Summary of evaluated and expired attempts.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={BookOpenCheck} label="Total attempts" value={quizAnalytics.totalAttempts}/><MetricCard icon={TrendingUp} label="Average percentage" value={`${quizAnalytics.averagePercentage}%`} accent="indigo"/><MetricCard icon={CheckCircle2} label="Passed attempts" value={quizAnalytics.passedAttempts} accent="green"/><MetricCard icon={CircleX} label="Failed attempts" value={quizAnalytics.failedAttempts} accent="red"/></div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-slate-900">Recent performance</h3></div>{quizAnalytics.recentPerformance.length === 0 ? <EmptyState text="Your evaluated quiz attempts will appear here."/> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Quiz</th><th className="px-5 py-3">Score</th><th className="px-5 py-3">Outcome</th><th className="px-5 py-3">Submitted</th></tr></thead><tbody className="divide-y divide-slate-100">{quizAnalytics.recentPerformance.map((item, index) => <tr key={item.attemptId || `${item.quizTitle}-${index}`}><td className="px-5 py-4"><p className="font-semibold text-slate-800">{item.quizTitle}</p><p className="mt-0.5 text-xs text-slate-500">{item.courseTitle}</p></td><td className="px-5 py-4"><p className="font-semibold text-slate-800">{item.obtainedMarks} / {item.totalMarks}</p><p className="mt-0.5 text-xs text-slate-500">{item.percentage}%</p></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "expired" ? "bg-amber-50 text-amber-800" : item.isPassed ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{item.status === "expired" ? "Expired" : item.isPassed ? "Passed" : "Failed"}</span></td><td className="px-5 py-4 text-slate-500">{formatDate(item.submittedAt)}</td></tr>)}</tbody></table></div>}</div>
    </section>

    <section aria-labelledby="topic-performance-heading"><div className="mb-4"><h2 id="topic-performance-heading" className="text-xl font-bold text-slate-900">Topic-wise performance</h2><p className="mt-1 text-sm text-slate-500">Accuracy and marks from answered quiz questions.</p></div>{topicAnalytics.topicPerformance.length === 0 ? <EmptyState text="Topic insights will appear after you complete quizzes with topic-tagged questions."/> : <div className="grid gap-4 lg:grid-cols-2">{topicAnalytics.topicPerformance.map((topic) => { const accuracy = clampPercentage(topic.accuracy); return <article key={topic.topic} className={`rounded-2xl border bg-white p-5 shadow-sm ${weakTopicNames.has(topic.topic) ? "border-amber-200" : "border-slate-200"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{topic.topic}</h3><p className="mt-1 text-xs text-slate-500">{topic.attemptedQuestions} questions attempted</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${weakTopicNames.has(topic.topic) ? "bg-amber-50 text-amber-800" : "bg-green-50 text-green-800"}`}>{topic.accuracy}% accuracy</span></div><div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${weakTopicNames.has(topic.topic) ? "bg-amber-500" : "bg-indigo-600"}`} style={{ width: `${accuracy}%` }}/></div><div className="mt-4 grid grid-cols-2 gap-3 text-sm"><p className="text-slate-600">Correct <strong className="ml-1 text-slate-900">{topic.correctAnswers}</strong></p><p className="text-slate-600">Incorrect <strong className="ml-1 text-slate-900">{topic.incorrectAnswers}</strong></p><p className="text-slate-600">Marks <strong className="ml-1 text-slate-900">{topic.obtainedMarks} / {topic.totalMarks}</strong></p><p className="text-slate-600">Status <strong className={weakTopicNames.has(topic.topic) ? "ml-1 text-amber-700" : "ml-1 text-green-700"}>{weakTopicNames.has(topic.topic) ? "Practice" : "On track"}</strong></p></div></article>; })}</div>}</section>

    <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><Target size={20} className="text-amber-700"/><h2 className="text-lg font-bold text-slate-900">Weak topic analysis</h2></div>{topicAnalytics.weakTopics.length ? <div className="mt-4 flex flex-wrap gap-2">{topicAnalytics.weakTopics.map((topic) => <span key={topic.topic} className="rounded-full border border-amber-200 bg-white px-3 py-1.5 text-sm font-medium text-amber-900">{topic.topic} · {topic.accuracy}%</span>)}</div> : <p className="mt-3 text-sm text-slate-600">No weak topics were identified in your current quiz data.</p>}<div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4"><h3 className="flex items-center gap-2 text-sm font-bold text-indigo-950"><Sparkles size={16}/>Personalized recommendation</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-indigo-900">{aiRecommendations || "Recommendations will appear when more performance data is available."}</p></div></section>

    <section aria-labelledby="course-completion-heading"><div className="mb-4"><h2 id="course-completion-heading" className="text-xl font-bold text-slate-900">Course completion</h2><p className="mt-1 text-sm text-slate-500">Lesson completion across your published enrolled courses.</p></div>{courseAnalytics.length === 0 ? <EmptyState text="Course completion data will appear for courses with published lessons."/> : <div className="grid gap-4 lg:grid-cols-2">{courseAnalytics.map((course) => <article key={course.courseId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{course.courseTitle}</h3><p className="mt-1 text-sm text-slate-500">{course.completedLessons} of {course.totalLessons} lessons complete</p></div><span className="font-bold text-indigo-700">{course.completionPercentage}%</span></div><div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${clampPercentage(course.completionPercentage)}%` }}/></div><div className="mt-3 flex justify-between text-xs text-slate-500"><span>{course.completedLessons} completed</span><span>{course.remainingLessons} remaining</span></div></article>)}</div>}</section>
  </main>;
}

function MetricCard({ icon: Icon, label, value, accent = "slate" }: { icon: typeof Award; label: string; value: string | number; accent?: "slate" | "indigo" | "green" | "red" }) {
  const colors = { slate: "bg-slate-100 text-slate-600", indigo: "bg-indigo-50 text-indigo-600", green: "bg-green-50 text-green-700", red: "bg-red-50 text-red-700" };
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[accent]}`}><Icon size={20}/></div><p className="mt-4 text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p></article>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{text}</div>;
}

function clampPercentage(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleDateString();
}
