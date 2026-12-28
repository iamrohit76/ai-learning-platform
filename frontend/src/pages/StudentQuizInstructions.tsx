import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getStudentQuizzes, startStudentQuiz, type StudentQuiz } from "../services/studentQuiz.service";

export default function StudentQuizInstructions() {
  const { quizId = "" } = useParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState<StudentQuiz | null>(null);

  useEffect(() => {
    let active = true;
    getStudentQuizzes(1, 1, quizId)
      .then((response) => {
        if (active) {
          const foundQuiz = response.data.quizzes.find((item) => item._id === quizId) || null;
          setQuiz(foundQuiz);
          if (!foundQuiz) setError("This quiz is unavailable or you are not enrolled in its course.");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
              "Unable to load quiz instructions."
          );
        }
      });
    return () => {
      active = false;
    };
  }, [quizId]);

  const begin = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await startStudentQuiz(quizId);
      navigate(`/student/quiz-attempts/${response.data.attempt.id}`, { state: response.data });
    } catch (reason) {
      const response = (reason as {
        response?: { data?: { message?: string; data?: { attemptId?: string } } };
      }).response?.data;
      if (response?.data?.attemptId) {
        navigate(`/student/quiz-results/${response.data.attemptId}`, { replace: true });
      } else {
        setError(response?.message || "Unable to start this quiz.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl p-5 sm:p-8">
      <button onClick={() => navigate("/student/quizzes")} className="text-sm font-semibold text-indigo-700">
        ← Back to quizzes
      </button>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{quiz?.title || "Before you begin"}</h1>
        {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
        {!quiz && !error && <p className="mt-4 text-slate-600">Loading quiz details…</p>}
        {quiz && (
          <>
            {quiz.description && <p className="mt-3 leading-relaxed text-slate-600">{quiz.description}</p>}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-slate-700">
              <span>{quiz.duration} minutes</span>
              <span>{quiz.totalQuestions} questions</span>
              <span>{quiz.totalMarks} total marks</span>
              <span>{quiz.passingMarks} passing marks</span>
              <span>
                {quiz.maxAttempts === null
                  ? "Unlimited attempts"
                  : `${quiz.remainingAttempts} of ${quiz.maxAttempts} attempts remaining`}
              </span>
              <span>{quiz.negativeMarking ? `−${quiz.negativeMarksPerWrongAnswer ?? 0} for each wrong answer` : "No negative marking"}</span>
            </div>
            {quiz.instructions && (
              <section className="mt-6 rounded-xl bg-indigo-50 p-4">
                <h2 className="font-semibold text-indigo-950">Instructor instructions</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-indigo-900">{quiz.instructions}</p>
              </section>
            )}
            <p className="mt-5 text-slate-600">
              Your timer starts when you begin and continues if you refresh or leave this page.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-700">
              <li>• Your answers are saved as you choose them.</li>
              <li>• You can navigate between questions and change an answer before submitting.</li>
              <li>• When time expires, saved answers are evaluated automatically.</li>
              <li>• Submit manually when you are finished.</li>
            </ul>
            {quiz.activeAttemptId ? (
              <Link
                to={`/student/quiz-attempts/${quiz.activeAttemptId}`}
                className="mt-7 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white"
              >
                Continue active attempt
              </Link>
            ) : (
              <button
                disabled={busy || quiz.remainingAttempts === 0}
                onClick={() => {
                  if (window.confirm("Begin this quiz now? Your timer will start.")) void begin();
                }}
                className="mt-7 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Starting…" : "Begin quiz"}
              </button>
            )}
          </>
        )}
      </section>
    </main>
  );
}
