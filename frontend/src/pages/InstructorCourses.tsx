import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Clock,
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import {
  createCourse,
  deleteCourse,
  getAvailableCourses,
  getCourseDetails,
  submitCourseForApproval,
  uploadCourseThumbnail,
  updateCourse,
  type Course,
  type CourseInput,
} from "../services/course.service";
import { getCategories, type Category } from "../services/adminCategories.service";
import CourseEditor from "../components/instructor/CourseEditor";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import AdminPagination from "../components/admin/AdminPagination";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import { AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { useAdminToast } from "../components/admin/AdminToast";

const PAGE_SIZE = 12;

export default function InstructorCourses() {
  const { courseId: routeCourseId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useAdminToast();

  const isCreateRoute = location.pathname.endsWith("/courses/create");
  const isEditRoute = Boolean(routeCourseId && location.pathname.endsWith("/edit"));

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Course["status"]>("");
  const [difficultyFilter, setDifficultyFilter] = useState<"" | Course["difficulty"]>("");
  const [sort, setSort] = useState<"newest" | "oldest" | "title_asc" | "title_desc">("newest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(isCreateRoute);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const isCourseFormOpen = isCreateRoute || (isEditRoute ? Boolean(editingCourse) : formOpen);

  const [submitTarget, setSubmitTarget] = useState<Course | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const result = await getCategories({ page: 1, limit: 50, isActive: "true" });
      setCategories(result.categories);
    } catch {
      // Categories are optional; CourseEditor falls back cleanly
    }
  }, []);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAvailableCourses(page, PAGE_SIZE, {
        search: search.trim() || undefined,
        category: categoryFilter || undefined,
        status: statusFilter || undefined,
        difficulty: difficultyFilter || undefined,
        sort,
      });
      setCourses(res.data);
      setTotal(res.pagination.total);
      setTotalPages(Math.max(1, res.pagination.totalPages));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Could not load your courses.");
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter, difficultyFilter, sort]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCategories(), 0);
    return () => window.clearTimeout(timer);
  }, [loadCategories]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCourses(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [loadCourses, search]);

  useEffect(() => {
    if (isEditRoute && routeCourseId) {
      void getCourseDetails(routeCourseId)
        .then((res) => {
          setEditingCourse(res.data);
          setFormError("");
          setFormOpen(true);
        })
        .catch(() => {
          toast.error("Course could not be loaded for editing.");
          navigate("/instructor/courses", { replace: true });
        });
    }
  }, [isCreateRoute, isEditRoute, routeCourseId, navigate, toast]);

  const closeForm = () => {
    setFormOpen(false);
    setEditingCourse(null);
    if (isCreateRoute || isEditRoute) {
      navigate("/instructor/courses", { replace: true });
    }
  };

  const handleSave = async (data: CourseInput, thumbnailFile?: File) => {
    setSaving(true);
    setFormError("");
    let detailsSaved = false;
    try {
      let savedCourse: Course;
      if (editingCourse) {
        savedCourse = await updateCourse(editingCourse._id, data);
      } else {
        savedCourse = await createCourse(data);
      }
      detailsSaved = true;
      setEditingCourse(savedCourse);
      if (thumbnailFile) {
        savedCourse = await uploadCourseThumbnail(savedCourse._id, thumbnailFile);
      }
      toast.success(editingCourse ? "Course updated successfully." : "Course created as a draft.");
      closeForm();
      await loadCourses();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setFormError(
        response.response?.data?.message ||
          (detailsSaved
            ? "Course details were saved, but the thumbnail could not be uploaded."
            : "Course could not be saved.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!submitTarget) return;
    setSubmitting(true);
    try {
      await submitCourseForApproval(submitTarget._id);
      toast.success(`"${submitTarget.title}" submitted for Admin approval.`);
      setSubmitTarget(null);
      await loadCourses();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Could not submit course.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCourse(deleteTarget._id);
      toast.success(`"${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      await loadCourses();
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Course could not be deleted.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Course Management
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">My Courses</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create courses, manage drafts, submit for Admin approval, and track publication status.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void loadCourses()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCourse(null);
              setFormError("");
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus size={16} /> Create Course
          </button>
        </div>
      </header>

      {/* Filters */}
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search courses by title…"
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </label>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "" | Course["status"]);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="pending">Pending Approval</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
        <select
          aria-label="Filter by difficulty"
          value={difficultyFilter}
          onChange={(e) => {
            setDifficultyFilter(e.target.value as "" | Course["difficulty"]);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <select
          aria-label="Sort courses"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as typeof sort);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title_asc">Title A–Z</option>
          <option value="title_desc">Title Z–A</option>
        </select>
      </section>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {/* Course List */}
      {loading ? (
        <AdminTableSkeleton rows={5} />
      ) : courses.length === 0 ? (
        <AdminEmptyState
          icon={BookOpen}
          title="No courses found"
          description="Create your first course draft or adjust your search and filter criteria."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingCourse(null);
                setFormError("");
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={16} /> Create Course
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <article
              key={course._id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative h-40 bg-gradient-to-br from-indigo-50 to-slate-100">
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-indigo-300">
                    <BookOpen size={40} />
                  </div>
                )}
                <div className="absolute right-3 top-3">
                  <AdminStatusBadge status={course.status} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                    {course.category}
                  </span>
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Clock size={12} /> {course.duration}m · {course.difficulty}
                  </span>
                </div>

                <Link
                  to={`/instructor/courses/${course._id}`}
                  className="mt-2.5 line-clamp-1 text-lg font-bold text-slate-900 hover:text-indigo-600"
                >
                  {course.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{course.shortDescription || course.description}</p>

                {course.status === "rejected" && course.review?.rejectionReason && (
                  <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    <strong>Rejection reason:</strong> {course.review.rejectionReason}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to={`/instructor/courses/${course._id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye size={13} /> Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourse(course);
                      setFormError("");
                      setFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 size={13} /> Edit
                  </button>
                  {(course.status === "draft" || course.status === "rejected") && (
                    <button
                      type="button"
                      onClick={() => setSubmitTarget(course)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Send size={13} /> Submit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(course)}
                    aria-label={`Delete ${course.title}`}
                    className="ml-auto rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <AdminPagination
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      {isCourseFormOpen && (
        <CourseEditor
          course={editingCourse}
          saving={saving}
          error={formError}
          onClose={closeForm}
          onSave={handleSave}
        />
      )}

      <ConfirmDialog
        open={Boolean(submitTarget)}
        title="Submit Course for Approval"
        description={`Submit "${submitTarget?.title}" to Administrators for review? Once approved, it will be published to students.`}
        confirmLabel="Submit for Review"
        loading={submitting}
        onConfirm={() => void handleSubmitForApproval()}
        onCancel={() => setSubmitTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Course"
        description={`Delete "${deleteTarget?.title}"? Courses with modules, lessons, materials, enrollments, or quizzes cannot be deleted.`}
        confirmLabel="Delete Course"
        tone="danger"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
