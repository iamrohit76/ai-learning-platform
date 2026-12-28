
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  Activity,
  Plus,
  Search,
  FileQuestion,
  Clock,
  Award,
  MoreVertical,
  Pencil,
  Trash2,
  Archive,
  Upload,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  AlertCircle,
  ClipboardList,
} from "lucide-react";
import { getInstructorOverview, type InstructorOverview } from "../services/instructorAnalytics.service";
import { getAvailableCourses, type Course } from "../services/course.service";

import {
  getQuizzes,
  deleteQuiz,
  updateQuizStatus,
  type Quiz,
} from "../services/quiz.service";

type FilterStatus = "all" | "draft" | "published" | "archived";

const PAGE_LIMIT = 10;
const FILTER_LIMIT = 50;

function Quizzes() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [courseFilter, setCourseFilter] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [overview, setOverview] = useState<InstructorOverview | null>(null);
  const [analyticsError, setAnalyticsError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalQuizzes, setTotalQuizzes] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const fetchQuizzes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getQuizzes(page, PAGE_LIMIT, {
        search: search.trim() || undefined,
        status: filter === "all" ? undefined : filter,
        courseId: courseFilter || undefined,
      });

      if (response.success) {
        setQuizzes(response.data.quizzes || []);
        setTotalPages(response.data.pagination.totalPages || 1);
        setTotalQuizzes(response.data.pagination.totalQuizzes || 0);
      } else {
        setError(response.message || "Unable to fetch quizzes.");
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Failed to load quizzes."
        );
      } else {
        setError("Something went wrong while loading quizzes.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, filter, courseFilter]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void fetchQuizzes(), search ? 250 : 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchQuizzes, search]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const [metrics, courseResponse] = await Promise.all([
        getInstructorOverview(),
        getAvailableCourses(1, FILTER_LIMIT),
      ]);
      setOverview(metrics);
      setCourses(courseResponse.data);
      setAnalyticsError("");
    } catch (reason: unknown) {
      const message = axios.isAxiosError(reason)
        ? reason.response?.data?.message
        : undefined;
      setAnalyticsError(message || "Quiz analytics could not be loaded.");
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void fetchAnalytics(), 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchAnalytics]);

  const filteredQuizzes = quizzes;
  const questionInsights = overview?.quizzes.questionPerformance
    .slice()
    .sort((left, right) => (left.accuracy ?? 101) - (right.accuracy ?? 101))
    .slice(0, 5) ?? [];

  const getQuizId = (quiz: Quiz) => quiz._id || quiz.id || "";

  const handleStatusChange = async (
    quiz: Quiz,
    status: "published" | "archived"
  ) => {
    const quizId = getQuizId(quiz);
    if (!quizId) return;

    const action = status === "published" ? "publish" : "archive";

    if (!window.confirm(`Are you sure you want to ${action} "${quiz.title}"?`)) {
      return;
    }

    try {
      setActionLoading(quizId);
      setError("");

      const response = await updateQuizStatus(quizId, status);

      if (!response.success) {
        setError(response.message || `Unable to ${action} quiz.`);
        return;
      }

      await Promise.all([fetchQuizzes(), fetchAnalytics()]);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || `Unable to ${action} quiz.`
        );
      } else {
        setError(`Unable to ${action} quiz.`);
      }
    } finally {
      setActionLoading(null);
      setOpenMenu(null);
    }
  };

  const handleDelete = async (quiz: Quiz) => {
    const quizId = getQuizId(quiz);
    if (!quizId) return;

    if (!window.confirm(`Delete "${quiz.title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setActionLoading(quizId);
      setError("");

      const response = await deleteQuiz(quizId);

      if (!response.success) {
        setError(response.message || "Unable to delete quiz.");
        return;
      }

      if (quizzes.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchQuizzes();
      }
      await fetchAnalytics();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Unable to delete quiz."
        );
      } else {
        setError("Unable to delete quiz.");
      }
    } finally {
      setActionLoading(null);
      setOpenMenu(null);
    }
  };

  const getStatusStyle = (status: Quiz["status"]) => {
    switch (status) {
      case "published":
        return "bg-green-50 text-green-700 border-green-200";
      case "draft":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "archived":
        return "bg-slate-100 text-slate-600 border-slate-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const formatDate = (date?: string) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* PAGE HEADER */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-indigo-600">
            <BookOpen size={17} />
            Assessment Management
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Quizzes & Assessments
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Create, manage and monitor your course assessments.
          </p>
        </div>

        <Link
          to="/quizzes/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
        >
          <Plus size={19} />
          Create Quiz
        </Link>
      </div>

      {/* STAT CARDS */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ClipboardList size={22} />
            </div>
            <span className="text-xs font-medium text-slate-400">
              All quizzes
            </span>
          </div>
          <p className="mt-5 text-3xl font-bold text-slate-900">
            {overview?.quizzes.total ?? totalQuizzes}
          </p>
          <p className="mt-1 text-sm text-slate-500">Total quizzes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <Upload size={22} />
          </div>
          <p className="mt-5 text-3xl font-bold text-slate-900">
            {overview?.quizzes.published ?? "—"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Published quizzes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Pencil size={22} />
          </div>
          <p className="mt-5 text-3xl font-bold text-slate-900">
            {overview?.quizzes.draft ?? "—"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Draft quizzes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Activity size={22} />
          </div>
          <p className="mt-5 text-3xl font-bold text-slate-900">
            {overview?.quizzes.totalAttempts ?? "—"}
          </p>
          <p className="mt-1 text-sm text-slate-500">Quiz attempts</p>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* SEARCH AND FILTER */}
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search quizzes..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter quizzes by course"
              value={courseFilter}
              onChange={(event) => {
                setCourseFilter(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              <option value="">All courses</option>
              {courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}
            </select>
            {(["all", "published", "draft", "archived"] as FilterStatus[]).map(
              (status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition ${
                    filter === status
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {status}
                </button>
              )
            )}

            <button
              onClick={fetchQuizzes}
              disabled={loading}
              title="Refresh quizzes"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {analyticsError && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{analyticsError}</p>}
        {overview && (
          <section className="mb-8 grid gap-4 lg:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">Average quiz score</h2>
              <p className="mt-3 text-3xl font-bold text-indigo-700">
                {overview.quizzes.averagePercentage === null ? "—" : `${overview.quizzes.averagePercentage}%`}
              </p>
              <p className="mt-1 text-sm text-slate-500">Calculated from evaluated and expired attempts.</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">Recent quiz activity</h2>
              {overview.quizzes.recentPerformance.length ? (
                <ul className="mt-3 space-y-2">
                  {overview.quizzes.recentPerformance.slice(0, 4).map((item, index) => (
                    <li key={`${item.quizId}-${item.submittedAt || index}`} className="flex flex-wrap justify-between gap-2 text-sm">
                      <span className="text-slate-700">{item.studentName} · {item.quizTitle}</span>
                      <span className="font-semibold text-slate-900">{item.percentage}%</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm text-slate-500">No quiz attempts recorded yet.</p>}
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h2 className="font-semibold text-slate-900">Question-level performance</h2>
              {questionInsights.length ? (
                <ul className="mt-3 divide-y divide-slate-100">
                  {questionInsights.map((item) => (
                    <li key={`${item.quizId}-${item.questionId}`} className="flex flex-wrap items-start justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{item.questionText}</p>
                        <p className="mt-1 text-xs text-slate-500">{item.quizTitle} · {item.courseTitle} · {item.answeredAttempts} answers</p>
                      </div>
                      <span className="text-sm font-semibold text-indigo-700">
                        {item.accuracy === null ? "—" : `${item.accuracy}% correct`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">Question-level results will appear after students submit new attempts.</p>
              )}
            </article>
          </section>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mx-5 mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="text-sm text-slate-500">Loading quizzes...</p>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          /* EMPTY STATE */
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
              <FileQuestion size={30} />
            </div>

            <h3 className="text-lg font-semibold text-slate-900">
              {search || filter !== "all"
                ? "No matching quizzes found"
                : "No quizzes available yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-500">
              {search || filter !== "all"
                ? "Try changing your search or status filter."
                : "Create your first quiz to start assessing student performance."}
            </p>

            {!search && filter === "all" && (
              <Link
                to="/quizzes/create"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus size={18} />
                Create Your First Quiz
              </Link>
            )}
          </div>
        ) : (
          /* QUIZ TABLE */
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Quiz Details</th>
                    <th className="px-6 py-4 font-semibold">Questions</th>
                    <th className="px-6 py-4 font-semibold">Duration</th>
                    <th className="px-6 py-4 font-semibold">Total Marks</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Created</th>
                    <th className="px-6 py-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredQuizzes.map((quiz) => {
                    const quizId = getQuizId(quiz);

                    return (
                      <tr key={quizId} className="transition hover:bg-slate-50">

                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                              <FileQuestion size={20} />
                            </div>

                            <div className="max-w-xs">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {quiz.title}
                              </p>
                              <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                                {quiz.description || "No description provided"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                            <FileQuestion size={15} />
                            {quiz.totalQuestions ?? 0}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                            <Clock size={15} />
                            {quiz.duration} min
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                            <Award size={15} />
                            {quiz.totalMarks}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(quiz.status)}`}
                          >
                            {quiz.status}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-500">
                          {formatDate(quiz.createdAt)}
                        </td>

                        <td className="relative px-6 py-5 text-right">
                          <button
                            onClick={() =>
                              setOpenMenu(openMenu === quizId ? null : quizId)
                            }
                            disabled={actionLoading === quizId}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                            aria-label="Quiz actions"
                          >
                            {actionLoading === quizId ? (
                              <RefreshCw size={18} className="animate-spin" />
                            ) : (
                              <MoreVertical size={19} />
                            )}
                          </button>

                          {openMenu === quizId && (
                            <div className="absolute right-8 top-14 z-20 w-48 rounded-xl border border-slate-200 bg-white p-2 text-left shadow-xl">

                              <Link
                                to={`/quizzes/${quizId}`}
                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                                onClick={() => setOpenMenu(null)}
                              >
                                <BookOpen size={16} />
                                View Details
                              </Link>

                              {quiz.status !== "published" && (
                                <Link
                                  to={`/quizzes/${quizId}/edit`}
                                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                                  onClick={() => setOpenMenu(null)}
                                >
                                  <Pencil size={16} />
                                  Edit Quiz
                                </Link>
                              )}

                              {quiz.status === "draft" && (
                                <button
                                  onClick={() =>
                                    handleStatusChange(quiz, "published")
                                  }
                                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-green-700 hover:bg-green-50"
                                >
                                  <Upload size={16} />
                                  Publish Quiz
                                </button>
                              )}

                              {quiz.status === "published" && (
                                <button
                                  onClick={() =>
                                    handleStatusChange(quiz, "archived")
                                  }
                                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-amber-700 hover:bg-amber-50"
                                >
                                  <Archive size={16} />
                                  Archive Quiz
                                </button>
                              )}

                              {quiz.status !== "published" && (
                                <button
                                  onClick={() => handleDelete(quiz)}
                                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 size={16} />
                                  Delete Quiz
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages} · {totalQuizzes} total quizzes
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={page >= totalPages}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Quizzes;
