import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  History,
  LoaderCircle,
  X,
  XCircle,
} from "lucide-react";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import AdminPagination from "../components/admin/AdminPagination";
import { AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { useAdminToast } from "../components/admin/AdminToast";
import {
  getAdminCourseOverview,
  getAvailableCourses,
  reviewCourse,
  type AdminCourseOverview,
  type Course,
} from "../services/course.service";

type Tab = "pending" | "published" | "rejected" | "all";
const PAGE_SIZE = 12;

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
};

export default function AdminCourseApprovals() {
  const toast = useAdminToast();
  const [tab, setTab] = useState<Tab>("pending");
  const [courses, setCourses] = useState<Course[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [preview, setPreview] = useState<AdminCourseOverview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<{
    course: Course;
    action: "approve" | "reject";
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAvailableCourses(page, PAGE_SIZE, {
        status: tab === "all" ? undefined : tab,
      });
      setCourses(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Approval queue could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, tab]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openPreview = async (courseId: string) => {
    setPreviewLoading(true);
    try {
      setPreview(await getAdminCourseOverview(courseId));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Course preview could not be loaded.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const submitReview = async (reason: string) => {
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      await reviewCourse(reviewTarget.course._id, {
        action: reviewTarget.action,
        reason,
      });
      toast.success(
        reviewTarget.action === "approve"
          ? `"${reviewTarget.course.title}" approved and published!`
          : `"${reviewTarget.course.title}" rejected with feedback sent to instructor.`
      );
      setReviewTarget(null);
      setPreview(null);
      await load();
    } catch (err) {
      const response = err as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not submit review decision.");
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: "pending", label: "Pending Review" },
    { key: "published", label: "Approved & Published" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All History" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
          <ClipboardCheck size={15} /> Quality Assurance
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Course Approval Workflow
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review course thumbnails, descriptions, modules, and lessons before allowing student access.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setTab(item.key);
              setPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === item.key
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Queue List */}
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
        ) : loading && courses.length === 0 ? (
          <AdminTableSkeleton rows={5} cols={5} />
        ) : courses.length === 0 ? (
          <AdminEmptyState
            icon={ClipboardCheck}
            title={
              tab === "pending"
                ? "No courses pending review"
                : "No courses in this view"
            }
            description={
              tab === "pending"
                ? "You are all caught up! Submitted courses from instructors will appear here."
                : "Switch tabs to view other course review records."
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {courses.map((course) => (
              <article
                key={course._id}
                className="flex flex-col gap-4 p-5 transition hover:bg-slate-50/70 md:flex-row md:items-center"
              >
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 md:w-36">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-slate-400">
                      <BookOpen size={24} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-slate-900">
                      {course.title}
                    </h2>
                    <AdminStatusBadge status={course.status} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {course.shortDescription || course.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>
                      Instructor: <strong className="text-slate-700">{course.instructor?.name || "Unavailable"}</strong>
                    </span>
                    <span>{course.category}</span>
                    <span className="capitalize">{course.difficulty}</span>
                    <span>{course.duration} min</span>
                    <span>
                      Modules: {course.stats?.modules ?? 0} · Lessons: {course.stats?.lessons ?? 0}
                    </span>
                  </div>
                  {course.review?.rejectionReason && course.status === "rejected" && (
                    <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                      <strong>Rejection reason:</strong> {course.review.rejectionReason}
                    </p>
                  )}
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock size={12} />
                    {course.review?.submittedAt
                      ? `Submitted ${formatDateTime(course.review.submittedAt)}`
                      : `Created ${formatDateTime(course.createdAt)}`}
                    {course.review?.reviewedAt && (
                      <>
                        {" "}· Reviewed {formatDateTime(course.review.reviewedAt)}
                        {typeof course.review.reviewedBy === "object" && course.review.reviewedBy
                          ? ` by ${course.review.reviewedBy.name}`
                          : ""}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void openPreview(course._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye size={14} /> Preview
                  </button>
                  {course.status === "pending" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setReviewTarget({ course, action: "approve" })}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewTarget({ course, action: "reject" })}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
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

      {previewLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading course preview…
          </div>
        </div>
      )}

      {/* Full Review Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreview(null);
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
                  <h2 className="text-lg font-bold text-slate-900">{preview.course.title}</h2>
                  <AdminStatusBadge status={preview.course.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {preview.course.category} · {preview.course.difficulty} · {preview.course.duration} minutes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {preview.course.thumbnail && (
                <img
                  src={preview.course.thumbnail}
                  alt={preview.course.title}
                  className="h-52 w-full rounded-xl bg-slate-100 object-cover"
                />
              )}

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Instructor</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {preview.course.instructor?.name || "Unavailable"}
                </p>
                <p className="text-xs text-slate-500">{preview.course.instructor?.email || ""}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">Course Description</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{preview.course.description}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Modules & Lessons ({preview.stats.modules} modules, {preview.stats.lessons} lessons)
                </h3>
                {preview.modules.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                    Warning: This course currently has no modules or lessons.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {preview.modules.map((mod) => (
                      <div key={mod._id} className="rounded-xl border border-slate-200 p-4">
                        <p className="text-sm font-semibold text-slate-900">
                          Module {mod.order}: {mod.title}
                        </p>
                        {mod.description && (
                          <p className="mt-1 text-xs text-slate-500">{mod.description}</p>
                        )}
                        <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2">
                          {mod.lessons.map((lesson) => (
                            <li key={lesson._id} className="flex justify-between text-xs text-slate-600">
                              <span>{lesson.order}. {lesson.title}</span>
                              <span className="text-slate-400">{lesson.duration} min</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Approval History */}
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <History size={15} className="text-indigo-600" /> Approval History
                </h3>
                {!preview.course.review?.history?.length ? (
                  <p className="mt-2 text-xs text-slate-500">No review history entries recorded yet.</p>
                ) : (
                  <ol className="mt-3 space-y-2.5 border-l-2 border-indigo-100 pl-4">
                    {preview.course.review.history.map((entry, idx) => (
                      <li key={idx} className="text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold capitalize text-slate-900">{entry.action}</span>
                          <span className="text-slate-400">· {formatDateTime(entry.reviewedAt)}</span>
                          {entry.reviewedBy && (
                            <span className="text-slate-500">by {entry.reviewedBy.name}</span>
                          )}
                        </div>
                        {entry.reason && (
                          <p className="mt-0.5 text-slate-600">Note: {entry.reason}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4">
              <div className="flex gap-2">
                {preview.course.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setReviewTarget({ course: preview.course, action: "approve" })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 size={15} /> Approve & Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewTarget({ course: preview.course, action: "reject" })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle size={15} /> Reject
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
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
            ? "Approve and publish course?"
            : "Reject course submission?"
        }
        description={
          reviewTarget?.action === "approve"
            ? `"${reviewTarget.course.title}" will immediately become visible and enrollable for students.`
            : `Provide clear feedback so the instructor knows what to fix in "${reviewTarget?.course.title}".`
        }
        confirmLabel={reviewTarget?.action === "approve" ? "Approve & Publish" : "Reject Course"}
        tone={reviewTarget?.action === "approve" ? "primary" : "danger"}
        requireReason={reviewTarget?.action === "reject"}
        reasonLabel="Rejection reason (required)"
        reasonPlaceholder="Explain what needs improvement before approval…"
        loading={submitting}
        onCancel={() => setReviewTarget(null)}
        onConfirm={(reason) => void submitReview(reason)}
      />
    </div>
  );
}
