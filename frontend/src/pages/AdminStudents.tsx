import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Trash2,
  Eye,
  LoaderCircle,
  Search,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import AdminPagination from "../components/admin/AdminPagination";
import { AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { useAdminToast } from "../components/admin/AdminToast";
import {
  getAdminUserOverview,
  getAdminUsers,
  updateAdminUserStatus,
  deleteAdminStudent,
  type AccountStatus,
  type AdminUser,
  type AdminUserOverview,
} from "../services/adminUsers.service";

const LIMIT = 15;
const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
};

export default function AdminStudents() {
  const toast = useAdminToast();
  const [students, setStudents] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [accountStatus, setAccountStatus] = useState<"" | AccountStatus>("");
  const [sort, setSort] = useState<"-createdAt" | "createdAt" | "name" | "-name">("-createdAt");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detail, setDetail] = useState<AdminUserOverview | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [pendingStatusChange, setPendingStatusChange] = useState<{
    user: AdminUser;
    nextStatus: AccountStatus;
  } | null>(null);
  const [updating, setUpdating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAdminUsers({
        page,
        limit: LIMIT,
        role: "student",
        search: search.trim() || undefined,
        accountStatus: accountStatus || undefined,
        sort,
      });
      setStudents(result.users);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Students could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [accountStatus, page, search, sort]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const openDetails = async (userId: string) => {
    setDetailLoading(true);
    try {
      setDetail(await getAdminUserOverview(userId));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Student details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  const confirmStatusUpdate = async () => {
    if (!pendingStatusChange) return;
    setUpdating(true);
    try {
      await updateAdminUserStatus(pendingStatusChange.user._id, pendingStatusChange.nextStatus);
      toast.success(
        `${pendingStatusChange.user.name}'s account is now ${pendingStatusChange.nextStatus}.`
      );
      setPendingStatusChange(null);
      await load();
      if (detail?.user._id === pendingStatusChange.user._id) {
        setDetail(await getAdminUserOverview(pendingStatusChange.user._id));
      }
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not update student status.");
    } finally {
      setUpdating(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setUpdating(true);
    try {
      await deleteAdminStudent(pendingDelete._id);
      toast.success(`${pendingDelete.name}'s account and learning records were deleted.`);
      setPendingDelete(null);
      if (detail?.user._id === pendingDelete._id) setDetail(null);
      if (students.length === 1 && page > 1) setPage((current) => current - 1);
      else await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not delete student account.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
          <Users size={15} /> User Management
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Student Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor student accounts, enrollments, learning progress, and access status.
        </p>
      </header>

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="relative md:col-span-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search students by name or email"
              placeholder="Search name or email…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
            />
          </label>
          <select
            aria-label="Filter by account status"
            value={accountStatus}
            onChange={(event) => {
              setAccountStatus(event.target.value as "" | AccountStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="">All account statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            aria-label="Sort students"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as typeof sort);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="-createdAt">Newest registrations</option>
            <option value="createdAt">Oldest registrations</option>
            <option value="name">Name A–Z</option>
            <option value="-name">Name Z–A</option>
          </select>
        </div>
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Students</h2>
            <p className="text-xs text-slate-500">{total.toLocaleString()} matching student account(s)</p>
          </div>
        </div>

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
        ) : loading && students.length === 0 ? (
          <AdminTableSkeleton rows={6} cols={6} />
        ) : students.length === 0 ? (
          <AdminEmptyState
            icon={Users}
            title="No matching students"
            description="Try adjusting your search query or account status filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Email Verification</th>
                  <th className="px-4 py-3">Enrollments</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr key={student._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                          {student.profile?.avatar ? (
                            <img src={student.profile.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            student.name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{student.name}</p>
                          <p className="truncate text-xs text-slate-500">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <AdminStatusBadge status={student.accountStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          student.isEmailVerified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {student.isEmailVerified ? "Verified" : "Unverified"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {student.enrollmentStats ? (
                        <span>
                          <strong>{student.enrollmentStats.total}</strong> total
                          <span className="ml-1.5 text-xs text-slate-400">
                            ({student.enrollmentStats.completed} completed)
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{formatDate(student.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void openDetails(student._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye size={14} /> Details
                        </button>
                        {student.accountStatus === "active" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingStatusChange({ user: student, nextStatus: "inactive" })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <UserX size={14} /> Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingStatusChange({ user: student, nextStatus: "active" })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            <UserCheck size={14} /> Activate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPendingDelete(student)}
                          aria-label={`Delete ${student.name}'s account`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!error && (
          <AdminPagination
            page={page}
            totalPages={totalPages}
            total={total}
            label="students"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {/* Details Loading Overlay */}
      {detailLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading student details…
          </div>
        </div>
      )}

      {/* Student Details Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetail(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-detail-title"
            className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
                  {detail.user.profile?.avatar ? (
                    <img src={detail.user.profile.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    detail.user.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 id="student-detail-title" className="text-lg font-bold text-slate-900">
                    {detail.user.name}
                  </h2>
                  <p className="text-xs text-slate-500">{detail.user.email}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close student details"
                onClick={() => setDetail(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Summary Meta */}
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Status</p>
                  <div className="mt-1.5"><AdminStatusBadge status={detail.user.accountStatus} /></div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Registered</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(detail.user.createdAt)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Quiz Attempts</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {detail.assessmentSummary?.totalAttempts ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Avg Quiz Score</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {detail.assessmentSummary?.averagePercentage != null
                      ? `${detail.assessmentSummary.averagePercentage}%`
                      : "—"}
                  </p>
                </div>
              </div>

              {detail.user.profile?.bio && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bio</h3>
                  <p className="mt-1 text-sm text-slate-700">{detail.user.profile.bio}</p>
                </div>
              )}

              {/* Enrollments & Progress */}
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Course Enrollments & Progress ({detail.enrollments?.length ?? 0})
                </h3>
                {!detail.enrollments?.length ? (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
                    This student has not enrolled in any courses yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {detail.enrollments.map((enrollment) => (
                      <div
                        key={enrollment._id}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <BookOpen size={16} className="shrink-0 text-indigo-600" />
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {enrollment.course?.title || "Unavailable course"}
                            </p>
                          </div>
                          <AdminStatusBadge status={enrollment.status} />
                        </div>
                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                            <span>
                              {enrollment.progress.completedLessons} / {enrollment.progress.totalLessons} lessons completed
                            </span>
                            <span className="font-semibold text-slate-800">
                              {enrollment.progress.percentage}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${enrollment.progress.percentage}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-400">
                            Enrolled {formatDate(enrollment.enrolledAt)}
                            {enrollment.progress.lastAccessedAt
                              ? ` · Last active ${formatDate(enrollment.progress.lastAccessedAt)}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Quiz Attempts */}
              {detail.recentAttempts && detail.recentAttempts.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Recent Assessments</h3>
                  <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5">Quiz</th>
                          <th className="px-3 py-2.5">Score</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.recentAttempts.slice(0, 8).map((attempt) => (
                          <tr key={attempt._id}>
                            <td className="px-3 py-2.5 font-medium text-slate-800">
                              {attempt.quiz?.title || "Quiz"}
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">
                              {attempt.obtainedMarks}/{attempt.totalMarks} ({Math.round(attempt.percentage)}%)
                            </td>
                            <td className="px-3 py-2.5">
                              <AdminStatusBadge
                                status={attempt.isPassed ? "approved" : attempt.status === "in_progress" ? "pending" : "rejected"}
                                label={attempt.status === "in_progress" ? "In progress" : attempt.isPassed ? "Passed" : "Failed"}
                              />
                            </td>
                            <td className="px-3 py-2.5 text-slate-500">
                              {formatDate(attempt.submittedAt || attempt.startedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <footer className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
              {detail.user.accountStatus === "active" ? (
                <button
                  type="button"
                  onClick={() =>
                    setPendingStatusChange({ user: detail.user, nextStatus: "inactive" })
                  }
                  className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Deactivate Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setPendingStatusChange({ user: detail.user, nextStatus: "active" })
                  }
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Activate Account
                </button>
              )}
              <button
                type="button"
                onClick={() => setPendingDelete(detail.user)}
                className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
              >
                Delete Account
              </button>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title={
          pendingStatusChange?.nextStatus === "active"
            ? "Activate student account?"
            : "Deactivate student account?"
        }
        description={
          pendingStatusChange?.nextStatus === "active"
            ? `Restore platform access for ${pendingStatusChange?.user.name}?`
            : `Deactivating ${pendingStatusChange?.user.name} will revoke their active session and block further login until reactivated.`
        }
        confirmLabel={pendingStatusChange?.nextStatus === "active" ? "Activate" : "Deactivate"}
        tone={pendingStatusChange?.nextStatus === "active" ? "primary" : "danger"}
        loading={updating}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={() => void confirmStatusUpdate()}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Permanently delete student account?"
        description={`This permanently deletes ${pendingDelete?.name}'s account, enrollments, progress, and quiz attempts. This action cannot be undone.`}
        confirmLabel="Delete student"
        tone="danger"
        loading={updating}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
