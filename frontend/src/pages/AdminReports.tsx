import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Flag,
  History,
  LoaderCircle,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import AdminPagination from "../components/admin/AdminPagination";
import { AdminKpiSkeleton, AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatCard from "../components/admin/AdminStatCard";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import { useAdminToast } from "../components/admin/AdminToast";
import {
  getAdminReportById,
  getAdminReports,
  moderateReport,
  type ContentReport,
  type ReportListResult,
  type ReportPriority,
  type ReportStatus,
  type ReportTargetType,
  type ResolutionAction,
} from "../services/adminReports.service";

const LIMIT = 15;
const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
};

export default function AdminReports() {
  const toast = useAdminToast();
  const [data, setData] = useState<ReportListResult | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | ReportStatus>("");
  const [targetType, setTargetType] = useState<"" | ReportTargetType>("");
  const [priority, setPriority] = useState<"" | ReportPriority>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<{
    report: ContentReport;
    targetPreview: Record<string, unknown> | null;
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [nextStatus, setNextStatus] = useState<Exclude<ReportStatus, "open">>("under_review");
  const [action, setAction] = useState<ResolutionAction>("none");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await getAdminReports({
          page,
          limit: LIMIT,
          search: search.trim() || undefined,
          status: status || undefined,
          targetType: targetType || undefined,
          priority: priority || undefined,
        })
      );
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Reported content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, priority, search, status, targetType]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const openReport = async (reportId: string) => {
    setDetailLoading(true);
    try {
      const result = await getAdminReportById(reportId);
      setSelected(result);
      setNextStatus(
        result.report.status === "open" ? "under_review" : result.report.status
      );
      setAction(result.report.resolutionAction || "none");
      setNote(result.report.resolutionNote || "");
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Report details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  const submitModeration = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await moderateReport(selected.report._id, {
        status: nextStatus,
        resolutionAction: nextStatus === "dismissed" ? "dismissed" : action,
        note: note.trim(),
      });
      setSelected({ ...selected, report: updated });
      toast.success(`Report marked as ${nextStatus.replace("_", " ")}.`);
      await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not update report.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
          <Flag size={15} /> Trust & Safety
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Reported Content Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review reported courses, lessons, materials, quizzes, and users, take moderation action, and track resolution history.
        </p>
      </header>

      {!data && loading ? (
        <AdminKpiSkeleton count={4} />
      ) : data ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard icon={Flag} title="Open Reports" value={data.summary.open} accent="rose" />
          <AdminStatCard icon={ShieldAlert} title="Under Review" value={data.summary.underReview} accent="amber" />
          <AdminStatCard icon={CheckCircle2} title="Resolved" value={data.summary.resolved} accent="emerald" />
          <AdminStatCard icon={Flag} title="Dismissed" value={data.summary.dismissed} accent="indigo" />
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search reports"
              placeholder="Search title or notes…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "" | ReportStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="under_review">Under review</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
          <select
            aria-label="Filter by content type"
            value={targetType}
            onChange={(e) => {
              setTargetType(e.target.value as "" | ReportTargetType);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All content types</option>
            <option value="course">Course</option>
            <option value="lesson">Lesson</option>
            <option value="material">Material</option>
            <option value="quiz">Quiz</option>
            <option value="user">User</option>
          </select>
          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value as "" | ReportPriority);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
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
        ) : !data || data.reports.length === 0 ? (
          <AdminEmptyState
            icon={Flag}
            title="No reports found"
            description="Reported courses, materials, quizzes, or users will appear here for moderation review."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Reported Item</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.reports.map((report) => (
                  <tr key={report._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {report.targetTitle || "Reported item"}
                      </p>
                      <p className="text-xs capitalize text-slate-500">{report.targetType}</p>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-slate-700">
                      {report.reason.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3.5">
                      <AdminStatusBadge status={report.priority} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{report.reportedBy?.name || "User"}</p>
                      <p className="text-xs capitalize text-slate-400">
                        {report.reportedBy?.role || ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <AdminStatusBadge status={report.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(report.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openReport(report._id)}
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
            label="reports"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {detailLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading report…
          </div>
        </div>
      )}

      {/* Moderation Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setSelected(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {selected.report.targetTitle || "Reported Content"}
                  </h2>
                  <AdminStatusBadge status={selected.report.status} />
                </div>
                <p className="mt-1 text-xs capitalize text-slate-500">
                  {selected.report.targetType} · {selected.report.reason.replace(/_/g, " ")} · Priority: {selected.report.priority}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4 text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Reporter</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {selected.report.reportedBy?.name || "Unavailable"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selected.report.reportedBy?.email || ""} · {selected.report.reportedBy?.role || ""}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Report Details</p>
                  <p className="mt-1 text-slate-700">
                    {selected.report.description || "No additional description provided."}
                  </p>
                </div>
              </div>

              {selected.targetPreview && (
                <div className="rounded-xl border border-slate-200 p-4 text-xs">
                  <p className="font-semibold uppercase tracking-wide text-slate-500">Target Snapshot</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {String(selected.targetPreview.title || selected.targetPreview.name || selected.report.targetTitle)}
                  </p>
                  {Boolean(selected.targetPreview.description) && (
                    <p className="mt-1 line-clamp-3 text-slate-600">
                      {String(selected.targetPreview.description)}
                    </p>
                  )}
                  {Boolean(selected.targetPreview.status || selected.targetPreview.accountStatus) && (
                    <p className="mt-2 text-slate-500">
                      Current status:{" "}
                      <strong className="capitalize text-slate-800">
                        {String(selected.targetPreview.status || selected.targetPreview.accountStatus)}
                      </strong>
                    </p>
                  )}
                </div>
              )}

              {/* Moderation Form */}
              <form onSubmit={(e) => void submitModeration(e)} className="space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                <h3 className="text-sm font-bold text-slate-900">Take Moderation Action</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    New Status
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as Exclude<ReportStatus, "open">)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal"
                    >
                      <option value="under_review">Under review</option>
                      <option value="resolved">Resolved</option>
                      <option value="dismissed">Dismissed</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Enforcement Action
                    <select
                      disabled={nextStatus === "dismissed"}
                      value={nextStatus === "dismissed" ? "dismissed" : action}
                      onChange={(e) => setAction(e.target.value as ResolutionAction)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal disabled:bg-slate-100"
                    >
                      <option value="none">No direct content change</option>
                      <option value="content_unpublished">Unpublish content (draft)</option>
                      <option value="content_archived">Archive content</option>
                      <option value="user_warned">Warn content owner</option>
                      <option value="user_suspended">Suspend user account</option>
                    </select>
                  </label>
                </div>
                <label className="block text-xs font-semibold text-slate-700">
                  Moderation Note
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Document your decision and any follow-up…"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal"
                  />
                </label>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {saving && <LoaderCircle size={15} className="animate-spin" />}
                    Save Decision
                  </button>
                </div>
              </form>

              {/* History */}
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <History size={15} className="text-indigo-600" /> Moderation History
                </h3>
                <ol className="mt-3 space-y-2 border-l-2 border-slate-200 pl-4 text-xs">
                  {selected.report.history.map((entry, idx) => (
                    <li key={idx}>
                      <span className="font-semibold text-slate-900">{entry.action}</span>
                      <span className="text-slate-400"> · {formatDate(entry.performedAt)}</span>
                      {entry.performedBy && (
                        <span className="text-slate-500"> by {entry.performedBy.name}</span>
                      )}
                      {entry.note && <p className="mt-0.5 text-slate-600">{entry.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <footer className="border-t border-slate-100 px-6 py-3.5 text-right">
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
    </div>
  );
}
