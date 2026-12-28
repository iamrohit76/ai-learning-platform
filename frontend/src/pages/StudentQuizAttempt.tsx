import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Clock, LoaderCircle, ShieldCheck } from "lucide-react";
import { resumeStudentQuiz, saveStudentAnswer, submitStudentQuiz, type QuizAttemptData } from "../services/studentQuiz.service";

export default function StudentQuizAttempt() {
  const { attemptId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const routeData = (location.state as QuizAttemptData | null) ?? null;
  const [data, setData] = useState<QuizAttemptData | null>(routeData);
  const [answers, setAnswers] = useState<Record<string, number | number[]>>(() => Object.fromEntries((routeData?.answers ?? []).map((answer) => [answer.questionId, answer.selectedOptionIndices ?? answer.selectedOptionIndex])));
  const [current, setCurrent] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!routeData);
  const [sending, setSending] = useState(false);
  const [submittedWithoutResult, setSubmittedWithoutResult] = useState(false);
  const submissionLock = useRef(false);

  useEffect(() => {
    if (data) return;
    resumeStudentQuiz(attemptId)
      .then((response) => {
        setData(response.data);
        setAnswers(Object.fromEntries(response.data.answers.map((answer) => [answer.questionId, answer.selectedOptionIndices ?? answer.selectedOptionIndex])));
      })
      .catch((reason: unknown) => {
        const response = (reason as {
          response?: { status?: number; data?: { message?: string; data?: { attemptId?: string } } };
        }).response;
        if (response?.status === 409 && response.data?.data?.attemptId) {
          navigate(`/student/quiz-results/${response.data.data.attemptId}`, { replace: true });
          return;
        }
        setError(response?.data?.message || "Could not resume this attempt.");
      })
      .finally(() => setLoading(false));
  }, [attemptId, data, navigate]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const question = data?.questions[current];
  const remaining = data ? Math.max(0, Math.ceil((new Date(data.attempt.expiresAt).getTime() - now) / 1000)) : 0;
  const clock = useMemo(() => `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`, [remaining]);

  const finish = useCallback(async (automatic = false) => {
    if (!data || submissionLock.current) return;
    submissionLock.current = true;
    setSending(true);
    setError("");
    try {
      const submittedAnswers = Object.entries(answers).map(([questionId, selected]) =>
        Array.isArray(selected)
          ? { questionId, selectedOptionIndices: selected }
          : { questionId, selectedOptionIndex: selected }
      );
      const response = await submitStudentQuiz(data.attempt.id, submittedAnswers);
      if (!response.data.result.resultAvailable) {
        setSubmittedWithoutResult(true);
        return;
      }
      navigate(`/student/quiz-results/${response.data.result.attemptId}`, { replace: true });
    } catch (reason) {
      setError((reason as { response?: { data?: { message?: string } } }).response?.data?.message || "Could not submit the quiz.");
      submissionLock.current = false;
    } finally {
      setSending(false);
      if (automatic) setError("Time ended. Checking your submitted result…");
    }
  }, [answers, data, navigate]);

  useEffect(() => {
    if (!data || remaining !== 0 || submissionLock.current) return;
    const timeout = window.setTimeout(() => void finish(true), 0);
    return () => window.clearTimeout(timeout);
  }, [data, finish, remaining]);

  const choose = async (questionId: string, selectedOptionIndex: number) => {
    if (!question) return;
    try {
      if (question.questionType === "multiple_select") {
        const currentAnswer = answers[questionId];
        const current = Array.isArray(currentAnswer) ? currentAnswer : [];
        const selectedOptionIndices = current.includes(selectedOptionIndex)
          ? current.filter((index) => index !== selectedOptionIndex)
          : [...current, selectedOptionIndex].sort((a, b) => a - b);
        setAnswers((previous) => {
          const next = { ...previous };
          if (selectedOptionIndices.length === 0) delete next[questionId];
          else next[questionId] = selectedOptionIndices;
          return next;
        });
        await saveStudentAnswer(attemptId, { questionId, selectedOptionIndices });
      } else {
        setAnswers((previous) => ({ ...previous, [questionId]: selectedOptionIndex }));
        await saveStudentAnswer(attemptId, { questionId, selectedOptionIndex });
      }
      setError("");
    } catch (reason) {
      setError((reason as { response?: { data?: { message?: string } } }).response?.data?.message || "Answer could not be saved. Please retry.");
    }
  };

  if (!data) return <main className="mx-auto max-w-4xl p-8">{error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p> : loading ? <LoaderCircle className="animate-spin text-indigo-600"/> : null}</main>;

  if (submittedWithoutResult) return <main className="mx-auto max-w-2xl p-5 sm:p-8"><section className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-700"><ShieldCheck size={28}/></div><h1 className="mt-5 text-2xl font-bold text-slate-900">Quiz submitted successfully</h1><p className="mt-3 leading-relaxed text-slate-600">The instructor has disabled immediate result visibility. Your result will be available when released.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><button onClick={() => navigate("/student/quizzes")} className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white">Back to quizzes</button><button onClick={() => navigate("/student/dashboard")} className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700">Go to dashboard</button></div></section></main>;

  return <main className="mx-auto max-w-6xl p-4 sm:p-7">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-indigo-600">Quiz in progress</p><h1 className="text-2xl font-bold text-slate-900">{data.quiz.title}</h1></div><div aria-live="polite" className={`flex items-center gap-2 rounded-xl px-4 py-3 font-bold ${remaining < 60 ? "bg-red-50 text-red-700" : "bg-indigo-50 text-indigo-700"}`}><Clock size={18}/>{clock}</div></header>
    {error && <p role="alert" className="mb-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-amber-800"><AlertCircle size={18}/>{error}</p>}
    <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        {question && <><p className="text-sm font-semibold text-indigo-600">Question {current + 1} of {data.questions.length} · {question.marks} marks</p><h2 className="mt-4 text-xl font-semibold leading-relaxed text-slate-900">{question.questionText}</h2><p className="mt-2 text-sm text-slate-500">{question.questionType === "multiple_select" ? "Select all answers that apply." : "Select one answer."}</p><div className="mt-6 space-y-3">{question.options.map((option, index) => { const selected = answers[question._id]; const checked = Array.isArray(selected) ? selected.includes(index) : selected === index; return <label key={`${question._id}-${index}`} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${checked ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}><input type={question.questionType === "multiple_select" ? "checkbox" : "radio"} name={question._id} checked={checked} onChange={() => void choose(question._id, index)} className="mt-1 accent-indigo-600"/><span>{option.text}</span></label>; })}</div></>}
        <div className="mt-8 flex justify-between"><button disabled={current === 0} onClick={() => setCurrent((value) => value - 1)} className="inline-flex items-center gap-1 rounded-lg border px-4 py-2 disabled:opacity-40"><ChevronLeft size={17}/>Previous</button><button disabled={current >= data.questions.length - 1} onClick={() => setCurrent((value) => value + 1)} className="inline-flex items-center gap-1 rounded-lg border px-4 py-2 disabled:opacity-40">Next<ChevronRight size={17}/></button></div>
      </section>
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-900">Question map</h2><div className="mt-4 grid grid-cols-5 gap-2">{data.questions.map((item, index) => <button key={item._id} aria-label={`Go to question ${index + 1}${answers[item._id] !== undefined ? ", answered" : ", unanswered"}`} onClick={() => setCurrent(index)} className={`h-10 rounded-lg text-sm font-semibold ${current === index ? "bg-indigo-600 text-white" : answers[item._id] !== undefined ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-600"}`}>{index + 1}</button>)}</div><p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="text-green-600"/>{Object.keys(answers).length} answered</p><button disabled={sending} onClick={() => { if (window.confirm("Submit this quiz now?")) void finish(); }} className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white disabled:opacity-50">{sending ? "Submitting…" : "Submit quiz"}</button></aside>
    </div>
  </main>;
}
