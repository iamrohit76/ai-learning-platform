import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Award, CheckCircle2, CircleHelp, CircleX, Clock3, LayoutDashboard, LoaderCircle, RefreshCw } from "lucide-react";
import { getStudentQuizResult, type StudentQuizResultData } from "../services/studentQuiz.service";

type ResultError = { status?: number; response?: { status?: number; data?: { message?: string } }; message?: string };

const getErrorMessage = (error: unknown) => {
  const reason = error as ResultError;
  const status = reason.response?.status ?? reason.status;
  if (status === 401) return "Your session has expired. Sign in again to view this result.";
  if (status === 403) return "Your quiz was submitted successfully, but the instructor has disabled immediate result visibility. Your result will be available when released.";
  if (status === 404) return "We could not find this quiz attempt. Check the link or return to your quizzes.";
  if (status === 409) return "This attempt is still being processed or its status changed. Try loading the result again.";
  if (status && status >= 500) return "The result service is temporarily unavailable. Please try again.";
  return reason.response?.data?.message || "We could not load this result. Please try again.";
};

const formatSubmissionTime = (value?: string) => {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
};

const formatDuration = (seconds?: number) => {
  if (!Number.isFinite(seconds)) return "Not available";
  const safeSeconds = Math.max(0, seconds || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
};

export default function QuizResult() {
  const { attemptId = "" } = useParams();
  const [data, setData] = useState<StudentQuizResultData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const invalidId = !/^[0-9a-fA-F]{24}$/.test(attemptId);

  const loadResult = useCallback(async () => {
    if (invalidId) {
      setError("This quiz attempt link is invalid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    setData(null);
    try {
      const response = await getStudentQuizResult(attemptId);
      setData(response.data.result);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [attemptId, invalidId]);

  useEffect(() => {
    const request = window.setTimeout(() => void loadResult(), 0);
    return () => window.clearTimeout(request);
  }, [loadResult]);

  if (loading) return <main className="mx-auto max-w-5xl p-5 sm:p-8"><div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white text-slate-600 shadow-sm"><LoaderCircle className="animate-spin text-indigo-600" size={30}/><p className="mt-4 font-medium">Loading your result…</p></div></main>;

  if (error || !data) return <main className="mx-auto max-w-3xl p-5 sm:p-8"><section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700"><AlertCircle size={24}/></div><h1 className="mt-4 text-2xl font-bold text-slate-900">Result unavailable</h1><p role="alert" className="mt-3 leading-relaxed text-slate-600">{error || "This attempt has not been evaluated yet."}</p><div className="mt-6 flex flex-wrap gap-3"><button onClick={() => void loadResult()} disabled={invalidId} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white disabled:opacity-50"><RefreshCw size={17}/>Try again</button><Link to="/quizzes" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700"><ArrowLeft size={17}/>Back to quizzes</Link></div></section></main>;

  const { quiz, result } = data;
  const expired = result.status === "expired";
  const passed = result.isPassed;
  const percentage = Number.isFinite(result.percentage) ? result.percentage : null;
  const progressWidth = percentage === null ? 0 : Math.min(100, Math.max(0, percentage));
  const questionStats = [
    { label: "Correct", value: result.correctAnswers, icon: CheckCircle2, color: "text-green-700", fill: "bg-green-500" },
    { label: "Wrong", value: result.wrongAnswers, icon: CircleX, color: "text-red-700", fill: "bg-red-500" },
    { label: "Unanswered", value: result.unanswered, icon: CircleHelp, color: "text-amber-700", fill: "bg-amber-400" },
  ];
  const validQuestionTotal = Number.isFinite(result.totalQuestions) && result.totalQuestions > 0;
  const breakdownTotal = questionStats.reduce((total, item) => total + (Number.isFinite(item.value) ? Math.max(0, item.value) : 0), 0);

  return <main className="mx-auto max-w-5xl p-5 sm:p-8">
    <header className="mb-6"><p className="text-sm font-semibold text-indigo-600">Quiz &amp; assessment</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Performance summary</h1><p className="mt-2 text-slate-600">Your quiz outcome and question-by-question totals.</p></header>
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start"><div><h2 className="text-2xl font-bold text-slate-900">{quiz.title || "Quiz result"}</h2>{quiz.description && <p className="mt-2 max-w-2xl text-slate-600">{quiz.description}</p>}<p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><Clock3 size={16}/>Submitted {formatSubmissionTime(data.submittedAt)}</p><p className="mt-1 text-sm text-slate-500">Student: <span className="font-semibold text-slate-700">{result.studentName || "You"}</span> · Attempt {result.attemptNumber} · Time taken {formatDuration(result.timeTakenSeconds)}</p><p className="mt-1 text-sm text-slate-500">Attempt status: <span className="font-semibold capitalize text-slate-700">{result.status || "evaluated"}</span></p></div>
        <div className={`flex shrink-0 items-center gap-3 rounded-2xl px-5 py-4 ${expired ? "bg-amber-50 text-amber-900" : passed ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"}`}>{expired ? <Clock3 size={25}/> : passed ? <CheckCircle2 size={25}/> : <CircleX size={25}/>}<div><p className="font-bold">{expired ? "Quiz expired" : passed ? "Congratulations! You Passed." : "You Did Not Pass."}</p>{percentage !== null && <p className="mt-0.5 text-sm">{percentage}% achieved</p>}</div></div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-sm text-slate-500">Obtained marks</p><p className="mt-2 text-2xl font-bold text-slate-900">{result.obtainedMarks ?? "—"}<span className="text-base font-medium text-slate-500"> / {result.totalMarks ?? "—"}</span></p></article>
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-sm text-slate-500">Percentage</p><p className="mt-2 text-2xl font-bold text-slate-900">{percentage === null ? "—" : `${percentage}%`}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-sm text-slate-500">Passing marks</p><p className="mt-2 text-2xl font-bold text-slate-900">{result.passingMarks ?? "—"}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-sm text-slate-500">Total questions</p><p className="mt-2 text-2xl font-bold text-slate-900">{result.totalQuestions ?? "—"}</p></article>
      </div>

      <section className="mt-7 rounded-2xl border border-slate-200 p-5 sm:p-6" aria-label="Percentage achieved"><div className="flex items-center justify-between gap-4"><h2 className="font-semibold text-slate-900">Score progress</h2><span className="font-bold text-indigo-700">{percentage === null ? "Unavailable" : `${percentage}%`}</span></div><div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Percentage score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage === null ? 0 : progressWidth}><div className="h-full rounded-full bg-indigo-600 transition-[width]" style={{ width: `${progressWidth}%` }}/></div><p className="mt-2 text-xs text-slate-500">Progress is capped visually at 100%.</p></section>

      <section className="mt-7" aria-labelledby="question-summary-heading"><h2 id="question-summary-heading" className="text-lg font-bold text-slate-900">Question performance</h2><div className="mt-4 grid gap-4 md:grid-cols-3">{questionStats.map(({ label, value, icon: Icon, color }) => <article key={label} className="rounded-2xl border border-slate-200 p-5"><div className={`flex items-center gap-2 text-sm font-semibold ${color}`}><Icon size={18}/>{label}</div><p className="mt-3 text-3xl font-bold text-slate-900">{Number.isFinite(value) ? value : "—"}</p></article>)}</div>
        <div className="mt-5 rounded-2xl border border-slate-200 p-5" aria-label="Question result breakdown"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-slate-900">Answer breakdown</h3><p className="text-sm text-slate-500">{validQuestionTotal ? `${result.totalQuestions} questions` : "Question totals unavailable"}</p></div>{validQuestionTotal ? <><div className="mt-4 flex h-4 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${result.correctAnswers} correct, ${result.wrongAnswers} wrong, ${result.unanswered} unanswered`}>{questionStats.map(({ label, value, fill }) => { const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0; return breakdownTotal > 0 && safeValue > 0 ? <div key={label} className={fill} style={{ width: `${(safeValue / breakdownTotal) * 100}%` }}/>: null; })}</div><div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">{questionStats.map(({ label, value, fill }) => <span key={label} className="inline-flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${fill}`}/>{label}: {Number.isFinite(value) ? value : "—"}</span>)}</div></> : <p className="mt-3 text-sm text-slate-500">The backend did not provide a question breakdown for this attempt.</p>}</div>
        {result.questions.length > 0 && <div className="mt-5 space-y-4" aria-label="Question answers and explanations">{result.questions.map((item, index) => {
          const labels = (indices: number[] | undefined) => (indices || []).map((optionIndex) => item.options[optionIndex]?.text).filter(Boolean).join(", ") || "No answer";
          const selectedAnswer = item.questionType === "multiple_select"
            ? labels(item.selectedOptionIndices)
            : item.selectedOptionIndex === undefined ? "No answer" : item.options[item.selectedOptionIndex]?.text || "No answer";
          const correctAnswer = item.questionType === "multiple_select"
            ? labels(item.correctOptionIndices)
            : item.correctOptionIndex === undefined ? "Unavailable" : item.options[item.correctOptionIndex]?.text || "Unavailable";
          return <article key={item.questionId} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-semibold text-slate-900">Question {index + 1}: {item.questionText}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.isCorrect ? "bg-green-50 text-green-700" : item.isAnswered ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{item.isCorrect ? "Correct" : item.isAnswered ? "Incorrect" : "Unanswered"} · {item.marksAwarded}/{item.marks} marks</span></div><p className="mt-3 text-sm text-slate-600">Your answer: <span className="font-medium text-slate-800">{selectedAnswer}</span></p><p className="mt-1 text-sm text-slate-600">Correct answer: <span className="font-medium text-slate-800">{correctAnswer}</span></p>{item.explanation && <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm leading-relaxed text-indigo-900">{item.explanation}</p>}</article>;
        })}</div>}
      </section>

      <nav aria-label="Result actions" className="mt-8 flex flex-wrap gap-3 border-t border-slate-100 pt-6"><Link to="/quizzes" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white"><ArrowLeft size={17}/>Back to quizzes</Link><Link to="/dashboard" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700"><LayoutDashboard size={17}/>Go to dashboard</Link></nav>
    </section>
    <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Award size={15}/>Scores and pass status are supplied by the quiz evaluator.</p>
  </main>;
}
