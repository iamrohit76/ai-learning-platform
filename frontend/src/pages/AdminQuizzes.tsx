import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  Award,
  CheckCircle2,
  ClipboardList,
  Eye,
  LoaderCircle,
  Lock,
  Search,
  X,
} from "lucide-react";
import AdminEmptyState from "../components/admin/AdminEmptyState";
import AdminPagination from "../components/admin/AdminPagination";
import { AdminKpiSkeleton, AdminTableSkeleton } from "../components/admin/AdminSkeleton";
import AdminStatCard from "../components/admin/AdminStatCard";
import AdminStatusBadge from "../components/admin/AdminStatusBadge";
import { BarComparisonChart } from "../components/admin/AdminCharts";
import { useAdminToast } from "../components/admin/AdminToast";
import {
  getAdminQuizDetail,
  getAdminQuizzes,
  type AdminQuizDetail,
  type AdminQuizListResult,
} from "../services/adminQuizzes.service";
import { getAvailableCourses, type Course } from "../services/course.service";
import { getAdminUsers, type AdminUser } from "../services/adminUsers.service";

const LIMIT = 15;
const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
};

export default function AdminQuizzes() {
  const toast = useAdminToast();
  const [data, setData] = useState<AdminQuizListResult | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | "draft" | "published" | "archived">("");
  const [courseId, setCourseId] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detail, setDetail] = useState<AdminQuizDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadFilters = useCallback(async () => {
    try {
      const [courseRes, instRes] = await Promise.all([
        getAvailableCourses(1, 50),
        getAdminUsers({ page: 1, limit: 50, role: "instructor", sort: "name" }),
      ]);
      setCourses(courseRes.data);
      setInstructors(instRes.users);
    } catch {
      // Optional filters
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await getAdminQuizzes({
          page,
          limit: LIMIT,
          search: search.trim() || undefined,
          status: status || undefined,
          courseId: courseId || undefined,
          instructorId: instructorId || undefined,
        })
      );
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || "Quiz monitoring data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [courseId, instructorId, page, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadFilters(), 0);
    return () => window.clearTimeout(timer);
  }, [loadFilters]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const openDetail = async (quizId: string) => {
    setDetailLoading(true);
    try {
      setDetail(await getAdminQuizDetail(quizId));
    } catch (reason) {
      const response = reason as { response?: { data?: { message?: string } } };
      toast.error(response.response?.data?.message || "Quiz details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <ClipboardList size={15} /> Assessment Oversight
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Quiz & Assessment Monitoring
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor quiz attempts, pass rates, and assessment activity across courses. Student results are strictly read-only.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          <Lock size={13} /> Read-only results monitoring
        </span>
      </header>

      {/* Summary KPIs */}
      {!data && loading ? (
        <AdminKpiSkeleton count={4} />
      ) : data ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            icon={ClipboardList}
            title="Total Quizzes"
            value={data.summary.totalQuizzes}
            detail={`${data.summary.publishedQuizzes} published · ${data.summary.draftQuizzes} draft`}
            accent="indigo"
          />
          <AdminStatCard
            icon={Activity}
            title="Total Attempts"
            value={data.summary.totalAttempts}
            detail={`${data.summary.completedAttempts} evaluated/completed`}
            accent="blue"
          />
          <AdminStatCard
            icon={CheckCircle2}
            title="Overall Pass Rate"
            value={
              data.summary.overallPassPercentage === null
                ? "—"
                : `${data.summary.overallPassPercentage}%`
            }
            detail="Across completed attempts"
            accent="emerald"
          />
          <AdminStatCard
            icon={Award}
            title="Average Score"
            value={data.summary.averageScore === null ? "—" : `${data.summary.averageScore}%`}
            detail="Across scored assessments"
            accent="violet"
          />
        </section>
      ) : null}

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search quizzes"
              placeholder="Search quiz title…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <select
            aria-label="Filter by course"
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All courses</option>
            {courses.map((c) => (
              <option key={c._id} value={c._id}>{c.title}</option>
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
              <option key={inst._id} value={inst._id}>{inst.name}</option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </section>

      {/* Table */}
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
          <AdminTableSkeleton rows={6} cols={7} />
        ) : !data || data.quizzes.length === 0 ? (
          <AdminEmptyState
            icon={ClipboardList}
            title="No quizzes found"
            description="No quizzes match your current filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Quiz</th>
                  <th className="px-4 py-3">Course / Instructor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Questions</th>
                  <th className="px-4 py-3">Attempts</th>
                  <th className="px-4 py-3">Pass %</th>
                  <th className="px-4 py-3">Avg Score</th>
                  <th className="px-5 py-3 text-right">Monitor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.quizzes.map((quiz) => (
                  <tr key={quiz._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{quiz.title}</p>
                      <p className="text-xs text-slate-500">
                        {quiz.duration} min · Pass {quiz.passingMarks}/{quiz.totalMarks}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{quiz.course?.title || "Unassigned"}</p>
                      <p className="text-xs text-slate-500">{quiz.instructor?.name || "—"}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <AdminStatusBadge status={quiz.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{quiz.totalQuestions}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{quiz.stats.totalAttempts}</p>
                      <p className="text-[11px] text-slate-500">
                        {quiz.stats.completedAttempts} done
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">
                      {quiz.stats.passPercentage === null ? "—" : `${quiz.stats.passPercentage}%`}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {quiz.stats.averagePercentage === null ? "—" : `${quiz.stats.averagePercentage}%`}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openDetail(quiz._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye size={13} /> Inspect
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
            label="quizzes"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {detailLoading && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40">
          <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm text-slate-600 shadow-lg">
            <LoaderCircle size={17} className="animate-spin text-indigo-600" />
            Loading quiz analytics…
          </div>
        </div>
      )}

      {/* Read-only Quiz Monitoring Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetail(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{detail.quiz.title}</h2>
                  <AdminStatusBadge status={detail.quiz.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {detail.quiz.course?.title || "No course"} · Instructor: {detail.quiz.instructor?.name || "—"} · {detail.quiz.duration} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] uppercase text-slate-500">Attempts</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{detail.stats.totalAttempts}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] uppercase text-slate-500">Pass Rate</p>
                  <p className="mt-1 text-xl font-bold text-emerald-700">
                    {detail.stats.passPercentage === null ? "—" : `${detail.stats.passPercentage}%`}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] uppercase text-slate-500">Average</p>
                  <p className="mt-1 text-xl font-bold text-indigo-700">
                    {detail.stats.averagePercentage === null ? "—" : `${detail.stats.averagePercentage}%`}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] uppercase text-slate-500">Questions</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{detail.questions.length}</p>
                </div>
              </div>

              <BarComparisonChart
                title="Score Distribution"
                subtitle="Completed assessment attempts grouped by score range"
                data={detail.scoreDistribution.map((b) => ({
                  label: b.range,
                  value: b.count,
                }))}
                color="#4f46e5"
                valueLabel="attempts"
              />

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Recent Assessment Activity</h3>
                  <span className="text-[11px] text-slate-400">Read-only audit log</span>
                </div>
                {detail.recentAttempts.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
                    No student attempts recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5">Student</th>
                          <th className="px-3 py-2.5">Score</th>
                          <th className="px-3 py-2.5">Result</th>
                          <th className="px-3 py-2.5">Submitted</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.recentAttempts.map((attempt) => (
                          <tr key={attempt._id}>
                            <td className="px-3 py-2.5">
                              <p className="font-medium text-slate-900">{attempt.student?.name || "Student"}</p>
                              <p className="text-[11px] text-slate-400">{attempt.student?.email || ""}</p>
                            </td>
                            <td className="px-3 py-2.5 font-medium text-slate-700">
                              {attempt.obtainedMarks}/{attempt.totalMarks} ({Math.round(attempt.percentage)}%)
                            </td>
                            <td className="px-3 py-2.5">
                              <AdminStatusBadge
                                status={
                                  attempt.status === "in_progress"
                                    ? "pending"
                                    : attempt.isPassed
                                    ? "approved"
                                    : "rejected"
                                }
                                label={
                                  attempt.status === "in_progress"
                                    ? "In progress"
                                    : attempt.isPassed
                                    ? "Passed"
                                    : "Failed"
                                }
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
                )}
              </div>
            </div>

            <footer className="border-t border-slate-100 px-6 py-3.5 text-right">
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
    </div>
  );
}
