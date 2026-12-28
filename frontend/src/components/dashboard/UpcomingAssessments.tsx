import { ArrowRight, CalendarClock, CheckCircle2, Clock3, FileQuestion, Play } from "lucide-react";
import { Link } from "react-router-dom";
import type { StudentQuiz, StudentQuizHistoryItem } from "../../services/studentQuiz.service";

interface UpcomingAssessmentsProps {
  quizzes: StudentQuiz[] | null;
  history: StudentQuizHistoryItem[] | null;
  loading: boolean;
}

function formatDueDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function UpcomingAssessments({
  quizzes,
  history,
  loading,
}: UpcomingAssessmentsProps) {
  const available = (quizzes ?? [])
    .filter((quiz) => quiz.activeAttemptId || quiz.remainingAttempts === null || (quiz.remainingAttempts ?? 0) > 0)
    .slice(0, 2);
  const recentResults = (history ?? []).slice(0, 2);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.035)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">Upcoming assessments</h2>
          <p className="mt-1 text-xs text-slate-500">Stay ready for your next checkpoint</p>
        </div>
        <Link to="/student/quizzes" aria-label="View all assessments" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600">
          <ArrowRight size={17}/>
        </Link>
      </div>

      {loading ? (
        <div className="mt-5 space-y-3" aria-label="Loading assessments">
          {[0, 1].map((item) => <div key={item} className="h-[76px] animate-pulse rounded-xl bg-slate-100"/> )}
        </div>
      ) : available.length ? (
        <div className="mt-4 divide-y divide-slate-100">
          {available.map((quiz) => (
            <article key={quiz._id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><FileQuestion size={17}/></span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-xs font-semibold text-slate-800">{quiz.title}</h3>
                <p className="mt-1 truncate text-[10px] text-slate-500">{quiz.course?.title || "Assessment"} · {quiz.duration} min · {quiz.totalQuestions} questions</p>
                <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-amber-700">
                  <CalendarClock size={11}/>
                  {quiz.endDate ? `Due ${formatDueDate(quiz.endDate)}` : `${quiz.remainingAttempts ?? "Unlimited"} attempt${quiz.remainingAttempts === 1 ? "" : "s"} remaining`}
                </p>
              </div>
              <Link
                to={quiz.activeAttemptId ? `/student/quiz-attempts/${quiz.activeAttemptId}` : `/student/quizzes/${quiz._id}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-2 text-[10px] font-bold text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-100"
              >
                <Play size={11} fill="currentColor"/>
                {quiz.activeAttemptId ? "Resume" : "Start"}
              </Link>
            </article>
          ))}
        </div>
      ) : recentResults.length ? (
        <div className="mt-4 divide-y divide-slate-100">
          {recentResults.map((attempt) => {
            const showScore = attempt.quiz?.showResultImmediately === true;
            const resultLabel = showScore
              ? `${attempt.percentage}%`
              : attempt.status === "expired" ? "Expired" : "Submitted";
            return (
              <div key={attempt._id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={17}/></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-800">{attempt.quiz?.title || "Assessment"}</p>
                  <p className="mt-1 text-[10px] text-slate-500">{attempt.quiz?.course?.title || "Completed assessment"} · Attempt {attempt.attemptNumber}</p>
                </div>
                <span className={`shrink-0 text-xs font-bold ${showScore && attempt.isPassed ? "text-emerald-600" : "text-slate-500"}`}>{resultLabel}</span>
                {showScore && <Link to={`/student/quiz-results/${attempt._id}`} aria-label={`View ${attempt.quiz?.title || "assessment"} result`} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600"><ArrowRight size={15}/></Link>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center">
          <Clock3 size={20} className="mx-auto text-slate-400"/>
          <p className="mt-2 text-xs font-semibold text-slate-700">No assessments due right now</p>
          <p className="mt-1 text-[10px] text-slate-500">Published quizzes for your courses will appear here.</p>
        </div>
      )}

      <Link to="/student/quizzes?tab=history" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900">
        View assessment history <ArrowRight size={14}/>
      </Link>
    </section>
  );
}
