import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Eye,
  GraduationCap,
  LoaderCircle,
  Search,
  UserCheck,
  UserX,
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

export default function AdminInstructors() {
  const toast = useAdminToast();
  const [instructors, setInstructors] = useState<AdminUser[]>([]);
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAdminUsers({
        page,
        limit: LIMIT,
        role: "instructor",
        search: search.trim() || undefined,
        accountStatus: accountStatus || undefined,
        sort,
      });
      setInstructors(result.users);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Instructors could not be loaded.");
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
      toast.error(response.response?.data?.message || "Instructor profile could not be loaded.");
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
      toast.error(response.response?.data?.message || "Could not update instructor status.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
          <GraduationCap size={15} /> User Management
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Instructor Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review instructor accounts, teaching portfolios, course statistics, and account status.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search instructors"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All account statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            aria-label="Sort instructors"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as typeof sort);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="-createdAt">Newest joined</option>
            <option value="createdAt">Oldest joined</option>
            <option value="name">Name A–Z</option>
            <option value="-name">Name Z–A</option>
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Instructors</h2>
          <p className="text-xs text-slate-500">{total.toLocaleString()} matching instructor account(s)</p>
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
        ) : loading && instructors.length === 0 ? (
          <AdminTableSkeleton rows={6} cols={6} />
        ) : instructors.length === 0 ? (
          <AdminEmptyState
            icon={GraduationCap}
            title="No matching instructors"
            description="Try updating your search or status filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Instructor</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Courses</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {instructors.map((instructor) => (
                  <tr key={instructor._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                          {instructor.profile?.avatar ? (
                            <img src={instructor.profile.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            instructor.name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{instructor.name}</p>
                          <p className="truncate text-xs text-slate-500">{instructor.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <AdminStatusBadge status={instructor.accountStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          instructor.isEmailVerified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {instructor.isEmailVerified ? "Verified" : "Unverified"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {instructor.courseStats ? (
                        <span>
                          <strong>{instructor.courseStats.total}</strong> total
                          <span className="ml-1.5 text-xs text-emerald-600">
                            {instructor.courseStats.published} live
                          </span>
                          {instructor.courseStats.pending > 0 && (
                            <span className="ml-1.5 text-xs text-amber-600">
                              · {instructor.courseStats.pending} pending
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{formatDate(instructor.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void openDetails(instructor._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye size={14} /> Profile
                        </button>
                        {instructor.accountStatus === "active" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingStatusChange({ user: instructor, nextStatus: "inactive" })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <UserX size={14} /> Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingStatusChange({ user: instructor, nextStatus: "active" })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            <UserCheck size={14} /> Activate
                          </button>
                        )}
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
            label="instructors"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {detailLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading instructor profile…
          </div>
        </div>
      )}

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
            aria-labelledby="instructor-detail-title"
            className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-blue-100 text-sm font-bold text-blue-700">
                  {detail.user.profile?.avatar ? (
                    <img src={detail.user.profile.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    detail.user.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 id="instructor-detail-title" className="text-lg font-bold text-slate-900">
                    {detail.user.name}
                  </h2>
                  <p className="text-xs text-slate-500">{detail.user.email}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close instructor profile"
                onClick={() => setDetail(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Status</p>
                  <div className="mt-1.5"><AdminStatusBadge status={detail.user.accountStatus} /></div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Courses</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {detail.courseSummary?.totalCourses ?? 0}{" "}
                    <span className="text-xs font-normal text-emerald-600">
                      ({detail.courseSummary?.publishedCourses ?? 0} live)
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Enrollments</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {detail.courseSummary?.totalEnrollments ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Quizzes</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {detail.courseSummary?.totalQuizzes ?? 0}
                  </p>
                </div>
              </div>

              {detail.user.profile?.bio && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bio</h3>
                  <p className="mt-1 text-sm text-slate-700">{detail.user.profile.bio}</p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Instructor Courses ({detail.courses?.length ?? 0})
                </h3>
                {!detail.courses?.length ? (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
                    This instructor has not created any courses yet.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                    {detail.courses.map((course) => (
                      <div key={course._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid h-10 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                            {course.thumbnail ? (
                              <img src={course.thumbnail} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <BookOpen size={16} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">{course.title}</p>
                            <p className="text-xs text-slate-500">
                              {course.category} · {course.moduleCount} modules · {course.enrollmentCount} students
                            </p>
                          </div>
                        </div>
                        <AdminStatusBadge status={course.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
                onClick={() => setDetail(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title={
          pendingStatusChange?.nextStatus === "active"
            ? "Activate instructor account?"
            : "Deactivate instructor account?"
        }
        description={
          pendingStatusChange?.nextStatus === "active"
            ? `Restore teaching access for ${pendingStatusChange?.user.name}?`
            : `Deactivating ${pendingStatusChange?.user.name} ends their active sessions and blocks access until reactivated.`
        }
        confirmLabel={pendingStatusChange?.nextStatus === "active" ? "Activate" : "Deactivate"}
        tone={pendingStatusChange?.nextStatus === "active" ? "primary" : "danger"}
        loading={updating}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={() => void confirmStatusUpdate()}
      />
    </div>
  );
}
