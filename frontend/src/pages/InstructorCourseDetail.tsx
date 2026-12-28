import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Clock,
  Edit3,
  FileText,
  History,
  Layers3,
  LoaderCircle,
  Send,
  Users,
} from "lucide-react";
import {
  getCourseOverview,
  submitCourseForApproval,
  type AdminCourseOverview,
} from "../services/course.service";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { useAdminToast } from "../components/admin/AdminToast";

export default function InstructorCourseDetail() {
  const { courseId } = useParams<{ courseId: string }>();
  const toast = useAdminToast();
  const [overview, setOverview] = useState<AdminCourseOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError("");
    try {
      const data = await getCourseOverview(courseId);
      setOverview(data);
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not load course details.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const handleSubmit = async () => {
    if (!overview) return;
    setSubmitting(true);
    try {
      await submitCourseForApproval(overview.course._id);
      toast.success("Course submitted for Admin approval.");
      setConfirmSubmit(false);
      await load();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not submit course.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-slate-500">
        <LoaderCircle className="animate-spin" />
        <span className="ml-2 text-sm">Loading course details…</span>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link to="/instructor/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline">
          <ArrowLeft size={16} /> Back to My Courses
        </Link>
        <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} /> {error || "Course not found."}
        </div>
      </div>
    );
  }

  const { course, modules, stats } = overview;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/instructor/courses"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft size={16} /> Back to My Courses
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/instructor/courses/${course._id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Edit3 size={15} /> Edit Course
          </Link>
          <Link
            to="/instructor/content"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Layers3 size={15} /> Manage Modules & Lessons
          </Link>
          {(course.status === "draft" || course.status === "rejected") && (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Send size={15} /> Submit for Approval
            </button>
          )}
        </div>
      </div>

      {/* Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-[280px_1fr]">
          <div className="h-52 bg-slate-100 md:h-auto">
            {course.thumbnail ? (
              <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-indigo-300">
                <BookOpen size={48} />
              </div>
            )}
          </div>
          <div className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <AdminStatusBadge status={course.status} />
              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {course.category}
              </span>
              <span className="inline-flex items-center gap-1 text-xs capitalize text-slate-500">
                <Clock size={12} /> {course.duration} mins · {course.difficulty}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">{course.title}</h1>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{course.description}</p>

            {course.status === "rejected" && course.review?.rejectionReason && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <strong>Admin Rejection Reason:</strong> {course.review.rejectionReason}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MiniStat icon={Layers3} label="Modules" value={stats.modules} />
        <MiniStat icon={BookOpen} label="Lessons" value={stats.lessons} />
        <MiniStat icon={FileText} label="Materials" value={stats.materials} />
        <MiniStat icon={ClipboardList} label="Quizzes" value={stats.quizzes} />
        <MiniStat icon={Users} label="Enrollments" value={stats.enrollments.total} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Curriculum */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Curriculum Outline</h2>
          {modules.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No modules created yet. Go to Modules & Lessons to build your curriculum.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {modules.map((mod) => (
                <div key={mod._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">
                      Module {mod.order}: {mod.title}
                    </h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      mod.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}>
                      {mod.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  {mod.lessons.length > 0 ? (
                    <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                      {mod.lessons.map((lesson) => (
                        <li key={lesson._id} className="flex items-center justify-between text-xs text-slate-600">
                          <span>
                            {lesson.order}. {lesson.title}
                          </span>
                          <span>
                            {lesson.duration}m · {lesson.isPublished ? "Published" : "Draft"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-400">No lessons in this module.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Review History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <History size={18} className="text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Approval History</h2>
          </div>
          {!course.review?.history?.length ? (
            <p className="py-8 text-center text-sm text-slate-500">No review events yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {course.review.history.map((entry, idx) => (
                <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold capitalize text-slate-800">{entry.action}</span>
                    <span className="text-slate-400">{new Date(entry.reviewedAt).toLocaleDateString()}</span>
                  </div>
                  {entry.reason && <p className="mt-1 text-slate-600">{entry.reason}</p>}
                  {entry.reviewedBy?.name && (
                    <p className="mt-1 text-slate-400">By {entry.reviewedBy.name}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmSubmit}
        title="Submit Course for Approval"
        description={`Submit "${course.title}" for Administrator review and publication?`}
        confirmLabel="Submit"
        loading={submitting}
        onConfirm={() => void handleSubmit()}
        onCancel={() => setConfirmSubmit(false)}
      />
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: typeof BookOpen; label: string; value: number }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between text-slate-500">
        <span className="text-xs font-semibold">{label}</span>
        <Icon size={16} className="text-indigo-600" />
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </article>
  );
}
