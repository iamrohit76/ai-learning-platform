import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  FileQuestion,
  History,
  LoaderCircle,
  XCircle,
} from "lucide-react";
import {
  getStudentQuizHistory,
  getStudentQuizzes,
  type StudentQuiz,
  type StudentQuizHistoryItem,
} from "../services/studentQuiz.service";

export default function StudentQuizzes() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "history" ? "history" : "available";
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  return <QuizList key={tab + page} tab={tab} page={page} navigate={(next, number) =>
    setParams({ ...(next === "history" && { tab: next }), ...(number > 1 && { page: String(number) }) })
  } />;
}

type QuizTab = "available" | "history";

function QuizList({ tab, page, navigate }: {
  tab: QuizTab;
  page: number;
  navigate: (tab: QuizTab, page: number) => void;
}) {
  const [quizzes, setQuizzes] = useState<StudentQuiz[]>([]);
  const [history, setHistory] = useState<StudentQuizHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pages, setPages] = useState(1);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const request = tab === "available" ? getStudentQuizzes(page, 12) : getStudentQuizHistory(page, 12);
    request
      .then(({ data }) => {
        if (!active) return;
        if ("quizzes" in data) setQuizzes(data.quizzes);
        else setHistory(data.attempts);
        setPages(data.pagination.totalPages);
      })
      .catch((e: unknown) =>
        active && setError(
          (e as { response?: { data?: { message?: string } } }).response?.data?.message ||
            "Could not load quizzes."
        )
      )
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tab, page, retry]);

  function navigateList(nextTab: typeof tab, nextPage = 1) {
    if (nextTab !== tab || nextPage !== page) return navigate(nextTab, nextPage);
    setLoading(true);
    setError("");
    setRetry(value => value + 1);
  }

  return (
    <main className="mx-auto max-w-6xl p-5 sm:p-8">
      <p className="text-sm font-semibold text-indigo-600">Learning · Assessments</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Quizzes & Assessments</h1>
      <p className="mt-2 text-slate-600">
        Attempt published assessments or review your completed quiz history and explanations.
      </p>

      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => navigateList("available")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "available"
              ? "bg-indigo-600 text-white"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
          }`}
        >
          Available Quizzes
        </button>
        <button
          type="button"
          onClick={() => navigateList("history")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "history"
              ? "bg-indigo-600 text-white"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
          }`}
        >
          <History size={15} /> Past Attempts
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-6 flex gap-2 rounded-xl bg-red-50 p-4 text-red-700">
          <AlertCircle size={19} />
          {error}
          <button className="ml-3 underline" onClick={() => navigateList(tab, page)}>Retry</button>
        </p>
      )}

      {loading ? (
        <div className="mt-10 flex justify-center text-indigo-600">
          <LoaderCircle className="animate-spin" />
        </div>
      ) : error ? null : tab === "available" ? (
        (quizzes.length ? (
          <section className="mt-8 grid gap-5 md:grid-cols-2">
            {quizzes.map((quiz) => (
              <article
                key={quiz._id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-xl font-bold text-slate-900">{quiz.title}</h2>
                <p className="mt-2 min-h-12 text-sm text-slate-600">
                  {quiz.description || "Complete this assessment to check your understanding."}
                </p>
                <p className="mt-1 text-xs font-medium text-indigo-700">
                  {quiz.course?.title || "Standalone assessment"}
                </p>
                <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Clock size={16} />
                    {quiz.duration} min
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FileQuestion size={16} />
                    {quiz.totalQuestions} questions
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Award size={16} />
                    {quiz.totalMarks} marks · pass {quiz.passingMarks}
                  </span>
                  <span>
                    {quiz.remainingAttempts === null
                      ? `${quiz.attemptsUsed} attempts · unlimited`
                      : `${quiz.remainingAttempts} of ${quiz.maxAttempts} attempts remaining`}
                  </span>
                </div>
                {quiz.activeAttemptId ? (
                  <Link
                    to={`/student/quiz-attempts/${quiz.activeAttemptId}`}
                    className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                  >
                    Continue quiz
                  </Link>
                ) : quiz.remainingAttempts === null || quiz.remainingAttempts > 0 ? (
                  <Link
                    to={`/student/quizzes/${quiz._id}`}
                    className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                  >
                    View instructions
                  </Link>
                ) : (
                  <p className="mt-6 inline-flex rounded-xl bg-slate-100 px-5 py-3 font-semibold text-slate-500">
                    No attempts remaining
                  </p>
                )}
              </article>
            ))}
          </section>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
            There are no available quizzes right now.
          </div>
        ))
      ) : history.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
          You have not completed any quizzes yet.
        </div>
      ) : (
        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Quiz</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((attempt) => (
                  <tr key={attempt._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {attempt.quiz?.title || "Quiz"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {attempt.quiz?.course?.title || "Standalone assessment"} · Attempt {attempt.attemptNumber}
                      </p>
                    </td>
                    {attempt.quiz?.showResultImmediately ? <>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {attempt.obtainedMarks}/{attempt.totalMarks} ({Math.round(attempt.percentage)}%)
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          attempt.isPassed
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {attempt.isPassed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {attempt.isPassed ? "Passed" : "Failed"}
                      </span>
                    </td>
                    </> : <td colSpan={2} className="px-4 text-slate-500">Result unavailable</td>}
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {attempt.submittedAt
                        ? new Date(attempt.submittedAt).toLocaleString()
                        : new Date(attempt.startedAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {attempt.quiz?.showResultImmediately && <Link
                        to={`/student/quiz-results/${attempt._id}`}
                        className="inline-flex rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                      >
                        View Result
                      </Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {!loading && !error && pages > 1 && (
        <nav aria-label="Quiz pages" className="mt-5 flex items-center justify-center gap-4 text-sm">
          <button disabled={page <= 1} onClick={() => navigateList(tab, page - 1)} className="p-2 text-indigo-700 disabled:text-slate-400">Previous</button>
          <span>Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => navigateList(tab, page + 1)} className="p-2 text-indigo-700 disabled:text-slate-400">Next</button>
        </nav>
      )}
    </main>
  );
}
