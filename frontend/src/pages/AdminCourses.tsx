import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Archive,
  BookOpen,
  CheckCircle2,
  Eye,
  Layers,
  LoaderCircle,
  Search,
  Trash2,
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
  deleteCourse,
  getAdminCourseOverview,
  getAvailableCourses,
  reviewCourse,
  type AdminCourseOverview,
  type Course,
} from "../services/course.service";
import { getAdminUsers, type AdminUser } from "../services/adminUsers.service";
import { getCategories, type Category } from "../services/adminCategories.service";

const PAGE_SIZE = 15;
const actionButton = "inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold";
type CourseStatus = "" | Course["status"];
type Difficulty = "" | Course["difficulty"];

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
};

export default function AdminCourses() {
  const toast = useAdminToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructors, setInstructors] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CourseStatus>("");
  const [difficulty, setDifficulty] = useState<Difficulty>("");
  const [category, setCategory] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [overview, setOverview] = useState<AdminCourseOverview | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    course: Course;
    type: "archive" | "restore" | "delete";
  } | null>(null);
  const [acting, setActing] = useState(false);

  const loadFilters = useCallback(async () => {
    try {
      const [catRes, instRes] = await Promise.all([
        getCategories({ page: 1, limit: 100 }),
        getAdminUsers({ page: 1, limit: 50, role: "instructor", sort: "name" }),
      ]);
      setCategories(catRes.categories);
      setInstructors(instRes.users);
    } catch {
      // Keep UI usable even if optional dropdowns fail
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAvailableCourses(page, PAGE_SIZE, {
        search: search.trim() || undefined,
        status: status || undefined,
        difficulty: difficulty || undefined,
        category: category || undefined,
        instructor: instructorId || undefined,
      });
      setCourses(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Courses could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [category, difficulty, instructorId, page, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadFilters(), 0);
    return () => window.clearTimeout(timer);
  }, [loadFilters]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const openOverview = async (courseId: string) => {
    setDetailsLoading(true);
    try {
      setOverview(await getAdminCourseOverview(courseId));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Course overview could not be loaded.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const executeConfirm = async (reason: string) => {
    if (!confirmAction) return;
    setActing(true);
    try {
      if (confirmAction.type === "delete") {
        await deleteCourse(confirmAction.course._id);
        toast.success(`Deleted "${confirmAction.course.title}".`);
        if (overview?.course._id === confirmAction.course._id) setOverview(null);
      } else {
        await reviewCourse(confirmAction.course._id, {
          action: confirmAction.type,
          reason,
        });
        toast.success(
          confirmAction.type === "archive"
            ? `"${confirmAction.course.title}" has been archived.`
            : `"${confirmAction.course.title}" is now published.`
        );
        if (overview?.course._id === confirmAction.course._id) {
          setOverview(await getAdminCourseOverview(confirmAction.course._id));
        }
      }
      setConfirmAction(null);
      await load();
    } catch (err) {
      const response = err as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Action failed.");
    } finally {
      setActing(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setDifficulty("");
    setCategory("");
    setInstructorId("");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
          <BookOpen size={15} /> Content Management
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Course Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse, filter, inspect modules and lessons, and manage publication status across all courses.
        </p>
      </header>

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <label className="relative xl:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search courses"
              placeholder="Search course title…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by instructor"
            value={instructorId}
            onChange={(e) => {
              setInstructorId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All instructors</option>
            {instructors.map((inst) => (
              <option key={inst._id} value={inst._id}>
                {inst.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as CourseStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="pending">Pending review</option>
            <option value="draft">Draft</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">All Courses</h2>
          <p className="text-xs text-slate-500">{total.toLocaleString()} matching course(s)</p>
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
        ) : loading && courses.length === 0 ? (
          <AdminTableSkeleton rows={6} cols={7} />
        ) : courses.length === 0 ? (
          <AdminEmptyState
            icon={BookOpen}
            title="No matching courses"
            description="Adjust your search or filters to see more courses."
          />
        ) : (
          <div className="@container overflow-x-auto">
            <table className="w-full min-w-[960px] table-fixed text-left text-sm">
              <colgroup>
                <col />
                <col className="w-[19%]" />
                <col className="w-[13%]" />
                <col className="w-28" />
                <col className="w-28" />
                <col className="w-32" />
                <col className="w-40 @[1160px]:w-64" />
              </colgroup>
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-4 py-3">Instructor</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Content</th>
                  <th className="px-4 py-3">Enrollments</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((course) => (
                  <tr key={course._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="hidden h-11 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-slate-400 @[1040px]:grid">
                          {course.thumbnail ? (
                            <img src={course.thumbnail} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <BookOpen size={16} />
                          )}
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p title={course.title} className="line-clamp-2 font-semibold wrap-anywhere text-slate-900">{course.title}</p>
                          <p className="text-xs capitalize text-slate-500">
                            {course.difficulty} · {course.duration} min
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 wrap-anywhere">
                      <p className="font-medium text-slate-800">
                        {course.instructor?.name || "Unavailable"}
                      </p>
                      <p title={course.instructor?.email} className="truncate text-xs text-slate-500">{course.instructor?.email || ""}</p>
                    </td>
                    <td className="px-4 py-3.5 wrap-anywhere text-slate-600">{course.category}</td>
                    <td className="px-2 py-3.5">
                      <AdminStatusBadge status={course.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Layers size={13} className="text-slate-400" />
                        {course.stats?.modules ?? 0} mod · {course.stats?.lessons ?? 0} les
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Users size={13} className="text-indigo-500" />
                        {course.stats?.enrollments ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void openOverview(course._id)}
                          title="View course"
                          className={`${actionButton} border-slate-200 text-slate-700 hover:bg-slate-50 @[1160px]:w-18`}
                        >
                          <Eye size={15} /><span className="sr-only @[1160px]:not-sr-only">View</span>
                        </button>
                        {course.status === "published" ? (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ course, type: "archive" })}
                            title="Archive course"
                            className={`${actionButton} border-amber-200 text-amber-800 hover:bg-amber-50 @[1160px]:w-24`}
                          >
                            <Archive size={15} /><span className="sr-only @[1160px]:not-sr-only">Archive</span>
                          </button>
                        ) : course.status === "archived" ? (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ course, type: "restore" })}
                            title="Restore course"
                            className={`${actionButton} border-emerald-200 text-emerald-700 hover:bg-emerald-50 @[1160px]:w-24`}
                          >
                            <CheckCircle2 size={15} /><span className="sr-only @[1160px]:not-sr-only">Restore</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ course, type: "delete" })}
                          aria-label={`Delete ${course.title}`}
                          title="Delete course"
                          className={`${actionButton} border-rose-200 text-rose-600 hover:bg-rose-50`}
                        >
                          <Trash2 size={13} />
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
            label="courses"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {detailsLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading course details…
          </div>
        </div>
      )}

      {/* Full Course Overview Modal */}
      {overview && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOverview(null);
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
                  <h2 className="text-lg font-bold text-slate-900">{overview.course.title}</h2>
                  <AdminStatusBadge status={overview.course.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {overview.course.category} · {overview.course.difficulty} · {overview.course.duration} min · Created {formatDate(overview.course.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOverview(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {overview.course.thumbnail && (
                <img
                  src={overview.course.thumbnail}
                  alt=""
                  className="h-48 w-full rounded-xl bg-slate-100 object-cover"
                />
              )}

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase text-slate-500">Enrollments</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">{overview.stats.enrollments.total}</p>
                  <p className="text-[11px] text-slate-500">
                    {overview.stats.enrollments.active} active · {overview.stats.enrollments.completed} done
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase text-slate-500">Modules</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">{overview.stats.modules}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase text-slate-500">Lessons</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">{overview.stats.lessons}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium uppercase text-slate-500">Quizzes</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">{overview.stats.quizzes}</p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">Description</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{overview.course.description}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">Instructor</h3>
                <p className="mt-1 text-sm text-slate-800">
                  {overview.course.instructor?.name || "Unavailable"}{" "}
                  <span className="text-xs text-slate-500">{overview.course.instructor?.email || ""}</span>
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Curriculum ({overview.modules.length} modules)
                </h3>
                {overview.modules.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">
                    No modules added yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {overview.modules.map((mod) => (
                      <div key={mod._id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            Module {mod.order}: {mod.title}
                          </p>
                          <AdminStatusBadge
                            status={mod.isPublished ? "published" : "draft"}
                          />
                        </div>
                        {mod.lessons.length > 0 && (
                          <ul className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2.5">
                            {mod.lessons.map((lesson) => (
                              <li
                                key={lesson._id}
                                className="flex items-center justify-between gap-2 text-xs text-slate-600"
                              >
                                <span>
                                  {lesson.order}. {lesson.title}
                                </span>
                                <span className="text-slate-400">
                                  {lesson.duration} min · {lesson.isPublished ? "Published" : "Draft"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <footer className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
              <div className="flex gap-2">
                {overview.course.status === "published" && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ course: overview.course, type: "archive" })}
                    className="rounded-xl border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                  >
                    Deactivate / Archive
                  </button>
                )}
                {overview.course.status === "archived" && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ course: overview.course, type: "restore" })}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Restore & Publish
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOverview(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "delete"
            ? "Delete course?"
            : confirmAction?.type === "archive"
            ? "Archive / deactivate course?"
            : "Restore and publish course?"
        }
        description={
          confirmAction?.type === "delete"
            ? `Delete "${confirmAction.course.title}"? Courses with dependent modules, enrollments, or quizzes cannot be deleted.`
            : confirmAction?.type === "archive"
            ? `Archiving "${confirmAction.course.title}" removes it from student discovery.`
            : `Restoring "${confirmAction?.course.title}" will make it visible to students again.`
        }
        confirmLabel={
          confirmAction?.type === "delete"
            ? "Delete"
            : confirmAction?.type === "archive"
            ? "Archive"
            : "Restore"
        }
        tone={confirmAction?.type === "delete" ? "danger" : confirmAction?.type === "archive" ? "warning" : "primary"}
        loading={acting}
        onCancel={() => setConfirmAction(null)}
        onConfirm={(reason) => void executeConfirm(reason)}
      />
    </div>
  );
}
