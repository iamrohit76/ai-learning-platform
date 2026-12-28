import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { getAvailableCourses, type Course } from "../services/course.service";
import { getCourseMaterials, type LearningMaterial } from "../services/material.service";
import {
  deleteInstructorAIDraft,
  generateAIDraft,
  getInstructorAIDrafts,
  updateInstructorAIDraft,
  type InstructorAIDraft,
  type InstructorAIDraftQuestion,
} from "../services/ai";

export default function InstructorAIDrafts() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [materialId, setMaterialId] = useState("");
  const [materialError, setMaterialError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);

  const [drafts, setDrafts] = useState<InstructorAIDraft[]>([]);
  const [selected, setSelected] = useState<InstructorAIDraft | null>(null);
  const [editableQuestions, setEditableQuestions] = useState<InstructorAIDraftQuestion[]>([]);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [courseRes, draftRes] = await Promise.all([
        getAvailableCourses(1, 50),
        getInstructorAIDrafts(1, 30),
      ]);
      setCourses(courseRes.data);
      setCourseId(current => courseRes.data.some(c => c._id === current) ? current : courseRes.data[0]?._id ?? "");
      setDrafts(draftRes.drafts);
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not load AI question drafts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData, refresh]);

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    void getCourseMaterials(courseId).then(list => {
      if (!active) return;
      setMaterials(list);
      setMaterialError(false);
    }).catch(() => {
      if (active) setMaterialError(true);
    });
    return () => { active = false; };
  }, [courseId, refresh]);

  const handleGenerate = async (event: FormEvent) => {
    event.preventDefault();
    if (!courseId || topic.trim().length < 2) {
      setError("Select a course and enter a topic with at least two characters.");
      return;
    }
    setGenerating(true);
    setError("");
    setNotice("");
    try {
      const draft = await generateAIDraft({
        courseId,
        ...(materialId && { materialId }),
        topic: topic.trim(),
        difficulty,
        numberOfQuestions,
      });
      setTopic("");
      setNotice("AI quiz draft generated! Review and approve questions below.");
      setSelected(draft);
      setEditableQuestions(draft.questions);
      await loadData();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "AI generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const openDraft = (draft: InstructorAIDraft) => {
    setSelected(draft);
    setEditableQuestions(draft.questions.map((q) => ({ ...q, options: q.options.map((o) => ({ ...o })) })));
    setNotice("");
    setError("");
  };

  const saveReview = async () => {
    if (!selected) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await updateInstructorAIDraft(selected._id, editableQuestions);
      setSelected(updated);
      setEditableQuestions(updated.questions);
      setNotice("Draft changes saved. Approved questions can now be imported into any draft quiz.");
      await loadData();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not save draft review.");
    } finally {
      setSaving(false);
    }
  };

  const removeDraft = async (draft: InstructorAIDraft) => {
    if (!window.confirm(`Delete AI draft "${draft.topic}"?`)) return;
    try {
      await deleteInstructorAIDraft(draft._id);
      if (selected?._id === draft._id) setSelected(null);
      setNotice("AI draft deleted.");
      await loadData();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not delete AI draft.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <Sparkles size={16} /> Instructor Studio
          </p>
          <h1 className="mt-1.5 text-3xl font-bold text-slate-900">AI Question Generator & Drafts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Generate MCQs from a topic or an uploaded course file, then review and edit each question.
          </p>
        </div>
        <button
          type="button"
          disabled={generating || loading}
          onClick={() => {
            setMaterials([]);
            setMaterialId("");
            setRefresh(value => value + 1);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
        >
          <RefreshCw size={15} /> Refresh
        </button>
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

      {/* Generator Form */}
      <form onSubmit={(e) => void handleGenerate(e)} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold text-slate-700">
          Course
          <select
            value={courseId}
            disabled={generating || loading}
            onChange={(e) => {
              setMaterials([]);
              setMaterialId("");
              setMaterialError(false);
              setCourseId(e.target.value);
            }}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal"
          >
            {courses.length ? (
              courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)
            ) : (
              <option value="">No courses</option>
            )}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Reference file (optional)
          <select
            disabled={generating || loading}
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal"
          >
            <option value="">Topic only</option>
            {materials.map(m => <option key={m._id} value={m._id}>{m.title}</option>)}
          </select>
          {materialError && <span className="mt-1 block text-amber-700">Files unavailable. Refresh to retry or use Topic only.</span>}
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Topic
          <input
            required
            minLength={2}
            maxLength={100}
            value={topic}
            disabled={generating}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Binary Trees"
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal"
          />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Difficulty & Count
          <div className="mt-1.5 flex gap-2">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-sm font-normal"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <input
              type="number"
              min={1}
              max={20}
              value={numberOfQuestions}
              onChange={(e) => setNumberOfQuestions(Number(e.target.value))}
              className="w-20 rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm font-normal"
            />
          </div>
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={generating || loading || !courseId || topic.trim().length < 2}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {generating ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {generating ? "Generating…" : "Generate Draft"}
          </button>
        </div>
      </form>

      {/* Drafts List + Editor */}
      <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-900">Saved AI Drafts ({drafts.length})</h2>
          </header>
          {loading ? (
            <div className="flex justify-center p-10"><LoaderCircle className="animate-spin text-indigo-600" /></div>
          ) : drafts.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">
              No drafts yet. Enter a topic above to generate your first draft.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {drafts.map((draft) => {
                const approved = draft.questions.filter((q) => q.status === "approved").length;
                return (
                  <div
                    key={draft._id}
                    className={`flex items-start justify-between gap-3 p-4 transition ${
                      selected?._id === draft._id ? "bg-indigo-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openDraft(draft)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-semibold text-slate-900">{draft.topic}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {draft.course?.title || "Course"} · {draft.difficulty} · {approved}/{draft.questions.length} approved
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${draft.topic}`}
                      onClick={() => void removeDraft(draft)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {!selected ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Select an AI draft on the left to review, edit, approve, or discard generated questions.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selected.topic}</h2>
                  <p className="text-xs text-slate-500">
                    Source: {selected.material?.title || "Topic only"} · Admin status:{" "}
                    <strong className="capitalize">{selected.adminReview?.status?.replace(/_/g, " ") || "pending instructor"}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveReview()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                  Save Review
                </button>
              </div>

              <div className="space-y-4">
                {editableQuestions.map((q, idx) => (
                  <article key={q._id || idx} className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase text-slate-500">Question {idx + 1}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditableQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, status: "approved" } : item))
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            q.status === "approved"
                              ? "bg-emerald-600 text-white"
                              : "border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditableQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, status: "discarded" } : item))
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            q.status === "discarded"
                              ? "bg-rose-600 text-white"
                              : "border border-rose-200 text-rose-700 hover:bg-rose-50"
                          }`}
                        >
                          <XCircle size={13} /> Discard
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={q.questionText}
                      onChange={(e) =>
                        setEditableQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, questionText: e.target.value } : item))
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />

                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${idx}`}
                            checked={q.correctOptionIndex === optIdx}
                            onChange={() =>
                              setEditableQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, correctOptionIndex: optIdx } : item
                                )
                              )
                            }
                          />
                          <input
                            value={opt.text}
                            onChange={(e) =>
                              setEditableQuestions((prev) =>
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
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    <input
                      value={q.explanation}
                      onChange={(e) =>
                        setEditableQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, explanation: e.target.value } : item))
                        )
                      }
                      placeholder="Explanation shown after submission…"
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600"
                    />
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
