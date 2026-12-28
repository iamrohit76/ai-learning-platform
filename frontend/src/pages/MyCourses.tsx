
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  ArrowRight,
  GraduationCap,
  Search,
} from "lucide-react";

import {
  getProgressDashboard,
  type ProgressDashboardCourse,
} from "../services/progress.service";

function MyCourses() {
  const [courses, setCourses] = useState<ProgressDashboardCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("enrolled");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getProgressDashboard();

        if (isMounted) {
          setCourses(data.courses);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const response = err as {
            response?: { data?: { message?: string } };
          };
          setError(response.response?.data?.message
            || (err instanceof Error ? err.message : "Unable to load your courses."));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCourses();

    return () => {
      isMounted = false;
    };
  }, [attempt]);

  const categories = Array.from(new Set(courses.map(item => item.enrollment.course?.category)
    .filter((value): value is string => Boolean(value)))).sort();

  const filteredCourses = courses.filter(({ enrollment }) => {
    const matchesSearch = enrollment.course?.title
      ?.toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesFilter =
      activeFilter === "all" ||
      enrollment.status === activeFilter;

    return matchesSearch && matchesFilter && (!category || category === enrollment.course.category);
  }).sort((left, right) => {
    if (sort === "title") return left.enrollment.course.title.localeCompare(right.enrollment.course.title);
    if (sort === "progress") return right.progress.percentage - left.progress.percentage;
    if (sort === "recent") return (right.lastAccessedAt ?? "").localeCompare(left.lastAccessedAt ?? "");
    return right.enrollment.enrolledAt.localeCompare(left.enrollment.enrolledAt);
  });

  const activeCount = courses.filter(
    (item) => item.enrollment.status === "active"
  ).length;

  const completedCount = courses.filter(
    (item) => item.enrollment.status === "completed"
  ).length;

  const filters = [
    { label: "All Courses", value: "all" },
    { label: "In Progress", value: "active" },
    { label: "Completed", value: "completed" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">

      {/* Header */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-indigo-600">
            <GraduationCap size={18} />
            My Learning
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            My Courses
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Manage your enrolled courses and continue learning.
          </p>
        </div>

        <Link
          to="/available-courses"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <BookOpen size={18} />
          Explore Courses
        </Link>
      </section>

      {/* Statistics */}
      <section className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Enrollments</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "..." : courses.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Courses</p>
          <h2 className="mt-3 text-3xl font-bold text-indigo-600">
            {loading ? "..." : activeCount}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Completed Courses</p>
          <h2 className="mt-3 text-3xl font-bold text-green-600">
            {loading ? "..." : completedCount}
          </h2>
        </div>
      </section>

      {/* Search and Filters */}
      <section className="space-y-4">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search your courses"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your courses..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select aria-label="Course category" value={category} onChange={e => setCategory(e.target.value)}
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-sm">
          <option value="">All categories</option>
          {categories.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Sort courses" value={sort} onChange={e => setSort(e.target.value)}
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-sm">
          <option value="enrolled">Recently enrolled</option>
          <option value="recent">Last accessed</option>
          <option value="progress">Highest progress</option>
          <option value="title">Title A–Z</option>
        </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter.value}
              aria-pressed={activeFilter === filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeFilter === filter.value
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
          <button onClick={() => setAttempt(n => n + 1)} className="ml-3 font-semibold underline">Retry</button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BookOpen size={30} />
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            No enrolled courses yet
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Explore available courses and start your learning journey.
          </p>

          <Link
            to="/available-courses"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Courses
            <ArrowRight size={17} />
          </Link>
        </div>
      )}

      {/* Filtered Empty State */}
      {!loading &&
        !error &&
        courses.length > 0 &&
        filteredCourses.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Search size={30} className="mx-auto text-slate-400" />
            <h3 className="mt-4 font-semibold text-slate-800">
              No matching courses found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try another search term or filter.
            </p>
          </div>
        )}

      {/* Course Grid */}
      {!loading && filteredCourses.length > 0 && (
        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map(({ enrollment, progress, lastAccessedAt, lastAccessedLesson }) => {
            const course = enrollment.course;

            if (!course) return null;

            const statusStyle = enrollment.status === "completed"
              ? "bg-purple-50 text-purple-700"
              : "bg-green-50 text-green-700";
            const instructorName = typeof course.instructor === "object"
              ? course.instructor?.name
              : undefined;

            return (
              <article
                key={enrollment._id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
              >
                {/* Thumbnail */}
                <div className="relative h-48 overflow-hidden bg-indigo-50">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      loading="lazy"
                      onError={e => { if (!e.currentTarget.src.endsWith("/course-placeholder.svg")) e.currentTarget.src = "/course-placeholder.svg"; }}
                      alt={course.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-indigo-400">
                      <BookOpen size={48} />
                    </div>
                  )}

                  <span
                    className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle}`}
                  >
                    {enrollment.status === "active" ? "In progress" : enrollment.status}
                  </span>
                </div>

                {/* Details */}
                <div className="p-5">
                  <div className="mb-3 flex flex-wrap gap-2">
                    {course.category && (
                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
                        {course.category}
                      </span>
                    )}

                    {course.difficulty && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                        {course.difficulty}
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-1 text-lg font-bold text-slate-900">
                    {course.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Instructor: {instructorName || "Unavailable"}
                  </p>

                  <p className="mt-2 line-clamp-3 min-h-[60px] text-sm leading-5 text-slate-500">
                    {course.shortDescription || course.description || "No description available."}
                  </p>

                  <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
                    <CalendarDays size={14} />
                    Enrolled on{" "}
                    {new Date(enrollment.enrolledAt).toLocaleDateString()}
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs"><span className="font-medium text-slate-600">Course progress</span><span className="font-bold text-indigo-700">{progress.percentage}%</span></div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${progress.percentage}%` }}/></div>
                    <p className="mt-2 text-xs text-slate-500">
                      {progress.totalLessons
                        ? `${progress.completedLessons} of ${progress.totalLessons} published lessons complete`
                        : "No published lessons are available yet."}
                    </p>
                    {lastAccessedLesson && lastAccessedAt && (
                      <p className="mt-1 truncate text-xs text-slate-400">
                        Last accessed: {lastAccessedLesson.title}
                        {lastAccessedLesson.module ? ` · ${lastAccessedLesson.module.title}` : ""}
                        {" · "}{new Date(lastAccessedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/student/learn/${course._id}${lastAccessedLesson ? "/" + lastAccessedLesson._id : ""}`}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    {enrollment.status === "completed"
                      ? "Review Course"
                      : "Continue Learning"}
                    <ArrowRight size={17} />
                  </Link>
                  <Link to={`/student/courses/${course._id}`} className="mt-2 block rounded-xl py-2.5 text-center text-sm font-semibold text-indigo-700 hover:bg-indigo-50">View Course</Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

export default MyCourses;
