import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  LoaderCircle,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getAvailableCourses, type Course } from "../services/course.service";
import {
  addApprovedAIQuestions,
  createQuiz,
  getQuizById,
  updateQuiz,
  type QuizQuestion,
} from "../services/quiz.service";
import { getInstructorAIDrafts, type InstructorAIDraft } from "../services/ai";

type EditableQuestion = QuizQuestion & { topic: string };

const emptyMcq = (order: number): EditableQuestion => ({
  questionText: "",
  topic: "General",
  questionType: "mcq",
  options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
  correctOptionIndex: 0,
  marks: 1,
  explanation: "",
  order,
});

export default function InstructorQuizEditor({ readOnly = false }: { readOnly?: boolean }) {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(quizId);

  const [courses, setCourses] = useState<Course[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [course, setCourse] = useState<string>("");
  const [duration, setDuration] = useState(20);
  const [passingMarks, setPassingMarks] = useState(1);
  const [maxAttempts, setMaxAttempts] = useState("");
  const [rewardXP, setRewardXP] = useState(0);
  const [rewardPoints, setRewardPoints] = useState(0);
  const [passBonusXP, setPassBonusXP] = useState(0);
  const [passBonusPoints, setPassBonusPoints] = useState(0);
  const [highScoreThreshold, setHighScoreThreshold] = useState(90);
  const [highScoreBonusXP, setHighScoreBonusXP] = useState(0);
  const [highScoreBonusPoints, setHighScoreBonusPoints] = useState(0);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [showResultImmediately, setShowResultImmediately] = useState(true);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [negativeMarksPerWrongAnswer, setNegativeMarksPerWrongAnswer] = useState(0);
  const [questions, setQuestions] = useState<EditableQuestion[]>([emptyMcq(1)]);
  const [quizStatus, setQuizStatus] = useState<string>("draft");

  const [aiDrafts, setAiDrafts] = useState<InstructorAIDraft[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [courseRes, draftRes] = await Promise.all([
        getAvailableCourses(1, 50),
        getInstructorAIDrafts(1, 30).catch(() => ({ drafts: [] })),
      ]);
      setCourses(courseRes.data);
      setAiDrafts(draftRes.drafts || []);

      if (quizId) {
        const res = await getQuizById(quizId);
        const q = res.data.quiz as typeof res.data.quiz & {
          shuffleQuestions?: boolean;
          showResultImmediately?: boolean;
          negativeMarking?: boolean;
          negativeMarksPerWrongAnswer?: number;
          instructions?: string;
          maxAttempts?: number | null;
          rewardXP?: number;
          rewardPoints?: number;
          passBonusXP?: number;
          passBonusPoints?: number;
          highScoreThreshold?: number;
          highScoreBonusXP?: number;
          highScoreBonusPoints?: number;
        };
        setTitle(q.title);
        setDescription(q.description || "");
        setInstructions(q.instructions || "");
        setCourse(typeof q.course === "string" ? q.course : q.course?._id || "");
        setDuration(q.duration);
        setPassingMarks(q.passingMarks);
        setMaxAttempts(q.maxAttempts ? String(q.maxAttempts) : "");
        setRewardXP(q.rewardXP ?? 0);
        setRewardPoints(q.rewardPoints ?? 0);
        setPassBonusXP(q.passBonusXP ?? 0);
        setPassBonusPoints(q.passBonusPoints ?? 0);
        setHighScoreThreshold(q.highScoreThreshold ?? 90);
        setHighScoreBonusXP(q.highScoreBonusXP ?? 0);
        setHighScoreBonusPoints(q.highScoreBonusPoints ?? 0);
        setQuizStatus(q.status);
        setShuffleQuestions(Boolean(q.shuffleQuestions));
        setShowResultImmediately(q.showResultImmediately !== false);
        setNegativeMarking(Boolean(q.negativeMarking));
        setNegativeMarksPerWrongAnswer(q.negativeMarksPerWrongAnswer ?? 0);
        if (q.questions?.length) {
          setQuestions(
            q.questions.map((item, idx) => ({
              ...item,
              topic: (item as EditableQuestion).topic || "General",
              order: item.order || idx + 1,
            }))
          );
        }
      }
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not load quiz details.");
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const rewardFields: Array<{
    label: string;
    value: number;
    onChange: (value: number) => void;
    max?: number;
  }> = [
    { label: "Completion XP", value: rewardXP, onChange: setRewardXP },
    { label: "Completion points", value: rewardPoints, onChange: setRewardPoints },
    { label: "Pass bonus XP", value: passBonusXP, onChange: setPassBonusXP },
    { label: "Pass bonus points", value: passBonusPoints, onChange: setPassBonusPoints },
    { label: "High-score threshold (%)", value: highScoreThreshold, onChange: setHighScoreThreshold, max: 100 },
    { label: "High-score bonus XP", value: highScoreBonusXP, onChange: setHighScoreBonusXP },
    { label: "High-score bonus points", value: highScoreBonusPoints, onChange: setHighScoreBonusPoints },
  ];

  const moveQuestion = (index: number, offset: number) => {
    setQuestions((current) => {
      const destination = index + offset;
      if (destination < 0 || destination >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
      return reordered.map((question, questionIndex) => ({
        ...question,
        order: questionIndex + 1,
      }));
    });
  };

  const importFromDraft = async (draft: InstructorAIDraft) => {
    const approved = draft.questions.filter((q) => q.status === "approved");
    if (!approved.length) {
      setError("No approved questions found in this draft. Approve questions in AI Question Drafts first.");
      return;
    }

    if (quizId && quizStatus !== "published") {
      try {
        await addApprovedAIQuestions(
          quizId,
          approved.map((q, idx) => ({
            questionText: q.questionText,
            topic: draft.topic,
            questionType: "mcq",
            options: q.options,
            correctOptionIndex: q.correctOptionIndex,
            marks: q.marks || 1,
            explanation: q.explanation || "",
            order: questions.length + idx + 1,
          })) as QuizQuestion[]
        );
        setImportOpen(false);
        setNotice(`Added ${approved.length} approved AI question(s) to quiz.`);
        await load();
        return;
      } catch (reason) {
        const response = reason as { response?: { data?: { message?: string } } };
        setError(response.response?.data?.message || "Could not import AI questions.");
        return;
      }
    }

    setQuestions((prev) => [
      ...prev,
      ...approved.map((q, idx) => ({
        questionText: q.questionText,
        topic: draft.topic,
        questionType: "mcq" as const,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        marks: q.marks || 1,
        explanation: q.explanation || "",
        order: prev.length + idx + 1,
      })),
    ]);
    setImportOpen(false);
    setNotice(`Imported ${approved.length} approved AI question(s) into the editor.`);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (readOnly) return;
    setSaving(true);
    setError("");
    setNotice("");

    const normalizedQuestions = questions.map((q, idx) => ({
      questionText: q.questionText.trim(),
      topic: (q.topic || "General").trim(),
      questionType: q.questionType,
      options: q.options.map((o) => ({ text: o.text.trim() })),
      ...(q.questionType === "multiple_select"
        ? { correctOptionIndices: q.correctOptionIndices || [] }
        : { correctOptionIndex: q.correctOptionIndex ?? 0 }),
      marks: Number(q.marks) || 1,
      explanation: (q.explanation || "").trim(),
      order: idx + 1,
    }));

    const payload = {
      title: title.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      maxAttempts: maxAttempts === "" ? null : Number(maxAttempts),
      course: course || null,
      duration: Number(duration),
      passingMarks: Number(passingMarks),
      shuffleQuestions,
      showResultImmediately,
      negativeMarking,
      negativeMarksPerWrongAnswer: negativeMarking ? Number(negativeMarksPerWrongAnswer) : 0,
      rewardXP: Number(rewardXP),
      rewardPoints: Number(rewardPoints),
      passBonusXP: Number(passBonusXP),
      passBonusPoints: Number(passBonusPoints),
      highScoreThreshold: Number(highScoreThreshold),
      highScoreBonusXP: Number(highScoreBonusXP),
      highScoreBonusPoints: Number(highScoreBonusPoints),
      questions: normalizedQuestions,
    };

    try {
      if (isEditing && quizId) {
        await updateQuiz(quizId, payload);
        setNotice("Quiz updated successfully.");
      } else {
        await createQuiz(payload);
        navigate("/instructor/quizzes", { replace: true });
      }
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not save quiz. Check all fields.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-indigo-600" size={28} />
      </div>
    );
  }

  const locked = readOnly || quizStatus === "published";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/instructor/quizzes")}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft size={16} /> Back to Quizzes
        </button>

        {!locked && (
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Sparkles size={15} /> Import Approved AI Questions
          </button>
        )}
      </div>

      <header>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {!isEditing ? "Create New Quiz" : locked ? `Quiz Details: ${title}` : `Edit Quiz: ${title}`}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Total Marks: <strong>{totalMarks}</strong> · Questions: <strong>{questions.length}</strong> · Status:{" "}
          <strong className="capitalize">{quizStatus}</strong>
        </p>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={17} /> {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={17} /> {notice}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Quiz Title
            <input
              required
              disabled={locked}
              minLength={3}
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Description
            <textarea
              disabled={locked}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Instructions
            <textarea
              disabled={locked}
              rows={3}
              maxLength={3000}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Explain quiz rules and submission expectations."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Course (optional)
            <select
              disabled={locked}
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm disabled:bg-slate-50"
            >
              <option value="">Standalone quiz</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">
              Duration (min)
              <input
                type="number"
                required
                min={1}
                disabled={locked}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Passing Marks
              <input
                type="number"
                required
                min={0}
                max={totalMarks}
                disabled={locked}
                value={passingMarks}
                onChange={(e) => setPassingMarks(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Maximum attempts
            <input
              type="number"
              min={1}
              disabled={locked}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(e.target.value)}
              placeholder="Unlimited"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">Leave blank for unlimited attempts.</span>
          </label>

          <div className="flex flex-wrap gap-5 pt-2 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                disabled={locked}
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
              />
              Shuffle questions
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                disabled={locked}
                checked={showResultImmediately}
                onChange={(e) => setShowResultImmediately(e.target.checked)}
              />
              Show result immediately
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                disabled={locked}
                checked={negativeMarking}
                onChange={(e) => setNegativeMarking(e.target.checked)}
              />
              Negative marking
            </label>
            {negativeMarking && (
              <input
                type="number"
                min={0.25}
                step={0.25}
                disabled={locked}
                value={negativeMarksPerWrongAnswer}
                onChange={(e) => setNegativeMarksPerWrongAnswer(Number(e.target.value))}
                placeholder="Deduction"
                className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-sm"
              />
            )}
          </div>
        </section>

        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <h2 className="font-semibold text-slate-900">Optional gamification rewards</h2>
            <p className="mt-1 text-xs text-slate-500">Rewards are awarded once per attempt after backend evaluation.</p>
          </div>
          {rewardFields.map(({ label, value, onChange, max }) => (
            <label key={label} className="block text-sm font-medium text-slate-700">
              {label}
              <input
                type="number"
                min={0}
                max={max}
                disabled={locked}
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-50"
              />
            </label>
          ))}
        </section>

        {/* Questions */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Questions ({questions.length})</h2>
            {!locked && (
              <button
                type="button"
                onClick={() => setQuestions((prev) => [...prev, emptyMcq(prev.length + 1)])}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus size={14} /> Add Question
              </button>
            )}
          </div>

          {questions.map((q, idx) => (
            <article key={idx} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-indigo-600">Question {idx + 1}</span>
                {!locked && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveQuestion(idx, -1)}
                      aria-label={`Move question ${idx + 1} up`}
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === questions.length - 1}
                      onClick={() => moveQuestion(idx, 1)}
                      aria-label={`Move question ${idx + 1} down`}
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowDown size={15} />
                    </button>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Delete question ${idx + 1}`}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-medium text-slate-600">
                  Question type
                  <select
                    disabled={locked}
                    value={q.questionType}
                    onChange={(event) => {
                      const questionType = event.target.value as EditableQuestion["questionType"];
                      setQuestions((previous) => previous.map((item, questionIndex) => {
                        if (questionIndex !== idx) return item;
                        const optionCount = questionType === "true_false" ? 2 : 4;
                        const options = Array.from(
                          { length: optionCount },
                          (_, optionIndex) => item.options[optionIndex] || { text: "" },
                        );
                        if (questionType === "multiple_select") {
                          return {
                            ...item,
                            questionType,
                            options,
                            correctOptionIndex: undefined,
                            correctOptionIndices: item.questionType === "multiple_select"
                              ? item.correctOptionIndices || [0, 1]
                              : [0, 1],
                          };
                        }
                        return {
                          ...item,
                          questionType,
                          options,
                          correctOptionIndex: Math.min(item.correctOptionIndex ?? 0, optionCount - 1),
                          correctOptionIndices: undefined,
                        };
                      }));
                    }}
                    className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-50"
                  >
                    <option value="mcq">Single choice</option>
                    <option value="multiple_select">Multiple select</option>
                    <option value="true_false">True / false</option>
                  </select>
                </label>
                <input
                  required
                  disabled={locked}
                  value={q.questionText}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, questionText: e.target.value } : item))
                    )
                  }
                  placeholder="Enter question text…"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2 disabled:bg-slate-50"
                />
                <div className="flex gap-2">
                  <input
                    required
                    disabled={locked}
                    value={q.topic}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, topic: e.target.value } : item))
                      )
                    }
                    placeholder="Topic"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    disabled={locked}
                    value={q.marks}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, marks: Number(e.target.value) } : item))
                      )
                    }
                    className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-500">
                {q.questionType === "multiple_select"
                  ? "Select every correct answer. At least two correct options are required."
                  : "Choose the single correct answer."}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => (
                  <label key={optIdx} className="flex items-center gap-2 text-sm">
                    <input
                      type={q.questionType === "multiple_select" ? "checkbox" : "radio"}
                      disabled={locked}
                      name={`q-correct-${idx}`}
                      checked={q.questionType === "multiple_select"
                        ? q.correctOptionIndices?.includes(optIdx) || false
                        : q.correctOptionIndex === optIdx}
                      onChange={() =>
                        setQuestions((prev) =>
                          prev.map((item, i) => {
                            if (i !== idx) return item;
                            if (item.questionType !== "multiple_select") {
                              return { ...item, correctOptionIndex: optIdx };
                            }
                            const selected = new Set(item.correctOptionIndices || []);
                            if (selected.has(optIdx)) selected.delete(optIdx);
                            else selected.add(optIdx);
                            return {
                              ...item,
                              correctOptionIndices: Array.from(selected).sort((a, b) => a - b),
                            };
                          })
                        )
                      }
                    />
                    <input
                      required
                      disabled={locked}
                      value={opt.text}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  options: item.options.map((o, oi) =>
                                    oi === optIdx ? { text: e.target.value } : o
                                  ),
                                }
                              : item
                          )
                        )
                      }
                      placeholder={`Option ${optIdx + 1}`}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm disabled:bg-slate-50"
                    />
                  </label>
                ))}
              </div>

              <input
                disabled={locked}
                value={q.explanation || ""}
                onChange={(e) =>
                  setQuestions((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, explanation: e.target.value } : item))
                  )
                }
                placeholder="Answer explanation (shown to students after submission)"
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 disabled:bg-slate-50"
              />
            </article>
          ))}
        </section>

        {!locked && (
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/instructor/quizzes")}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
              {isEditing ? "Save Quiz" : "Create Draft Quiz"}
            </button>
          </div>
        )}
      </form>

      {importOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4">
          <section className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Import Approved AI Questions</h2>
            <p className="mt-1 text-xs text-slate-500">
              Select an AI draft that has instructor-approved questions.
            </p>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {aiDrafts.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">No AI drafts available.</p>
              ) : (
                aiDrafts.map((draft) => {
                  const approvedCount = draft.questions.filter((q) => q.status === "approved").length;
                  return (
                    <button
                      key={draft._id}
                      type="button"
                      disabled={approvedCount === 0}
                      onClick={() => void importFromDraft(draft)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left hover:bg-indigo-50 disabled:opacity-40"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{draft.topic}</p>
                        <p className="text-xs text-slate-500">{draft.course?.title || "Course"}</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        {approvedCount} approved
                      </span>
                    </button>
                  );
                })
              )}
            </div>
            <div className="mt-4 text-right">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
