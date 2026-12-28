import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  History,
  LoaderCircle,
  Lock,
  Search,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import AdminPagination from "../components/admin/AdminPagination";
import { AdminKpiSkeleton, AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatCard from "../components/admin/AdminStatCard";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { useAdminToast } from "../components/admin/AdminToast";
import {
  getAdminAIDraftById,
  getAdminAIDrafts,
  reviewAdminAIDraft,
  type AIReviewStatus,
  type AdminAIDraft,
  type AdminAIDraftListResult,
} from "../services/adminAIContent.service";

const LIMIT = 15;
const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
};

export default function AdminAIContent() {
  const toast = useAdminToast();
  const [data, setData] = useState<AdminAIDraftListResult | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | AIReviewStatus>("");
  const [difficulty, setDifficulty] = useState<"" | "easy" | "medium" | "hard">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<AdminAIDraft | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<{
    draft: AdminAIDraft;
    action: "approve" | "reject";
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await getAdminAIDrafts({
          page,
          limit: LIMIT,
          search: search.trim() || undefined,
          status: status || undefined,
          difficulty: difficulty || undefined,
        })
      );
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "AI content drafts could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [difficulty, page, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const openDraft = async (draftId: string) => {
    setDetailLoading(true);
    try {
      setSelected(await getAdminAIDraftById(draftId));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Draft details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  const submitReview = async (note: string) => {
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      const updated = await reviewAdminAIDraft(reviewTarget.draft._id, {
        action: reviewTarget.action,
        note,
      });
      toast.success(
        reviewTarget.action === "approve"
          ? "AI draft cleared by admin. Content remains unpublished until instructor publishes quiz."
          : "AI draft rejected and instructor notified."
      );
      setReviewTarget(null);
      setSelected(updated);
      await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Review action failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Sparkles size={15} /> AI Quality Governance
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            AI Content Review
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Audit AI-generated quiz drafts. Drafts remain strictly unpublished until instructor review and approval are completed.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
          <Lock size={13} /> Instructor approval enforced
        </span>
      </header>

      {!data && loading ? (
        <AdminKpiSkeleton count={4} />
      ) : data ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard icon={Sparkles} title="Total AI Drafts" value={data.summary.total} accent="indigo" />
          <AdminStatCard icon={Lock} title="Awaiting Instructor" value={data.summary.pendingInstructor} accent="amber" />
          <AdminStatCard icon={CheckCircle2} title="Approved" value={data.summary.approved} accent="emerald" />
          <AdminStatCard icon={XCircle} title="Rejected" value={data.summary.rejected} accent="rose" />
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search topic"
              placeholder="Search topic…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <select
            aria-label="Filter by review status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "" | AIReviewStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All review statuses</option>
            <option value="pending_instructor">Awaiting instructor</option>
            <option value="pending_admin">Ready for admin</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value as "" | "easy" | "medium" | "hard");
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <div className="p-6">
            <p role="alert" className="flex items-center gap-2 text-sm text-rose-700">
              <AlertCircle size={17} /> {error}
            </p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : loading && !data ? (
          <AdminTableSkeleton rows={5} cols={6} />
        ) : !data || data.drafts.length === 0 ? (
          <AdminEmptyState
            icon={Sparkles}
            title="No AI-generated quiz drafts"
            description="When instructors generate AI question drafts from course materials, they will appear here for review."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Topic</th>
                  <th className="px-4 py-3">Course / Instructor</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Instructor Check</th>
                  <th className="px-4 py-3">Admin Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.drafts.map((draft) => (
                  <tr key={draft._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{draft.topic}</p>
                      <p className="text-xs text-slate-500">
                        {draft.questionStats.totalQuestions} question(s) · {draft.material?.title || "Topic only"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{draft.course?.title || "Course"}</p>
                      <p className="text-xs text-slate-500">{draft.instructor?.name || "Instructor"}</p>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-slate-700">{draft.difficulty}</td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={`font-semibold ${
                          draft.questionStats.approvedCount > 0
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {draft.questionStats.approvedCount}/{draft.questionStats.totalQuestions} approved
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <AdminStatusBadge status={draft.adminReview.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openDraft(draft._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye size={13} /> Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && !error && (
          <AdminPagination
            page={page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            label="AI drafts"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {detailLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading AI draft…
          </div>
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-bold text-slate-900">{selected.topic}</h2>
                  <AdminStatusBadge status={selected.adminReview.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {selected.course?.title || "Course"} · Instructor: {selected.instructor?.name || "—"} · Difficulty: {selected.difficulty}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {selected.questionStats.approvedCount === 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
                  <Lock size={16} className="mt-0.5 shrink-0" />
                  <p>
                    <strong>Instructor review required:</strong> None of the questions in this draft have been approved by the instructor yet. Admin approval is locked to prevent bypassing instructor review. You may still reject the draft if it violates quality standards.
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {selected.questions.map((question, idx) => (
                  <article key={question._id || idx} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {question.questionText}
                      </p>
                      <AdminStatusBadge status={question.status} />
                    </div>
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {question.options.map((opt, optIdx) => (
                        <li
                          key={optIdx}
                          className={`rounded-lg border px-3 py-1.5 text-xs ${
                            optIdx === question.correctOptionIndex
                              ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-800"
                              : "border-slate-100 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {opt.text}
                          {optIdx === question.correctOptionIndex && " ✓"}
                        </li>
                      ))}
                    </ul>
                    {question.explanation && (
                      <p className="mt-2.5 text-xs text-slate-500">
                        <strong>Explanation:</strong> {question.explanation}
                      </p>
                    )}
                  </article>
                ))}
              </div>

              {selected.adminReview.history?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <History size={15} className="text-indigo-600" /> Review History
                  </h3>
                  <ol className="mt-2 space-y-1.5 border-l-2 border-indigo-100 pl-4 text-xs">
                    {selected.adminReview.history.map((entry, idx) => (
                      <li key={idx}>
                        <span className="font-semibold capitalize text-slate-900">{entry.action}</span>
                        <span className="text-slate-400"> · {formatDate(entry.reviewedAt)}</span>
                        {entry.reviewedBy && <span className="text-slate-500"> by {entry.reviewedBy.name}</span>}
                        {entry.note && <p className="text-slate-600">{entry.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={selected.questionStats.approvedCount === 0}
                  title={
                    selected.questionStats.approvedCount === 0
                      ? "Instructor must approve at least one question first"
                      : "Approve AI draft"
                  }
                  onClick={() => setReviewTarget({ draft: selected, action: "approve" })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <CheckCircle2 size={15} /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => setReviewTarget({ draft: selected, action: "reject" })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <XCircle size={15} /> Reject
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(reviewTarget)}
        title={
          reviewTarget?.action === "approve"
            ? "Approve AI content draft?"
            : "Reject AI content draft?"
        }
        description={
          reviewTarget?.action === "approve"
            ? "Marking this draft approved clears administrative review. Content remains unpublished until the instructor publishes a quiz."
            : "Provide feedback so the instructor knows what needs correction in this AI-generated draft."
        }
        confirmLabel={reviewTarget?.action === "approve" ? "Approve Draft" : "Reject Draft"}
        tone={reviewTarget?.action === "approve" ? "primary" : "danger"}
        requireReason={reviewTarget?.action === "reject"}
        reasonLabel="Rejection reason (required)"
        loading={submitting}
        onCancel={() => setReviewTarget(null)}
        onConfirm={(note) => void submitReview(note)}
      />
    </div>
  );
}
