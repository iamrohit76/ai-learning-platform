import { CircleCheck, CircleX, Lightbulb, RotateCcw } from "lucide-react";
import type { AIQuestion } from "../services/ai";
import ChatAnswer from "./ChatAnswer";

type Props = {
  questions: AIQuestion[];
  answers: Record<number, number>;
  onChoose: (question: number, option: number) => void;
  onReset: () => void;
};

const letter = (index: number) => String.fromCharCode(65 + index);

export default function PracticeQuiz({ questions, answers, onChoose, onReset }: Props) {
  const answered = Object.keys(answers).length;
  const score = questions.filter((q, i) => answers[i] === q.correctOptionIndex).length;

  return (
    <section aria-label="Practice quiz" className="mt-6 space-y-5">
      <div className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-950">
        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
          <span>{answered} of {questions.length} answered</span>
          <span className="rounded-full bg-white px-3 py-1 text-emerald-800">{score} correct</span>
          {answered > 0 && (
            <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 text-indigo-700 hover:underline">
              <RotateCcw size={15} /> Try again
            </button>
          )}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-100">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${100 * answered / questions.length}%` }} />
        </div>
        {!answered && <p className="mt-2 text-slate-600">Choose an option to check your answer and see the explanation.</p>}
      </div>
      {questions.map((question, index) => {
        const selected = answers[index];
        const revealed = selected !== undefined;
        const correct = question.correctOptionIndex;
        const passed = selected === correct;
        return (
          <article key={index} aria-label={`Question ${index + 1}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-700">Question {index + 1}</h3>
            <div className="whitespace-pre-wrap text-base font-semibold leading-7 text-slate-900 [overflow-wrap:anywhere]">{question.questionText}</div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {question.options.map((option, i) => {
                const right = revealed && i === correct;
                const wrong = selected === i && !passed;
                const colors = right ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : wrong ? "border-rose-400 bg-rose-50 text-rose-900"
                  : "border-slate-200 text-slate-700 enabled:hover:border-indigo-400 enabled:hover:bg-indigo-50";
                return (
                  <button key={i} type="button" disabled={revealed} aria-pressed={selected === i}
                    onClick={() => onChoose(index, i)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${colors}`}>
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white font-bold ring-1 ring-slate-200">{letter(i)}</span>
                    <span className="flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{option.text}</span>
                    {right && <CircleCheck className="shrink-0 text-emerald-700" size={19} />}
                    {wrong && <CircleX className="shrink-0 text-rose-700" size={19} />}
                  </button>
                );
              })}
            </div>
            <div role="status">
              {revealed && (
                <p className={`mt-4 font-semibold [overflow-wrap:anywhere] ${passed ? "text-emerald-800" : "text-rose-800"}`}>
                  {passed ? "Correct!" : "Incorrect."} The answer is {letter(correct)}. {question.options[correct].text}
                </p>
              )}
            </div>
            {revealed && (
              <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/70 p-4">
                <h4 className="mb-2 flex items-center gap-2 font-semibold text-violet-800">
                  <Lightbulb size={18} /> Why {letter(correct)} is correct
                </h4>
                <ChatAnswer content={question.explanation} explanation />
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
