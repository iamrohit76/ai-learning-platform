import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Cloud,
  Code2,
  Database,
  Eye,
  GraduationCap,
  LoaderCircle,
  Search,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTypewriterText } from "../hooks/useTypewriterText";
import { enrollInCourse, getMyEnrollments } from "../services/enrollment.service";
import { getCategories, type Category } from "../services/adminCategories.service";
import type { Course } from "../services/course.service";
import { searchCourses, type CourseSearchResponse } from "../services/search.service";

const PAGE_SIZE = 12;
const COURSE_PLACEHOLDER = "/course-placeholder.svg";
const categoryPlaceholderPrompts = [
  "Search courses or instructors…",
  "Try a subject, skill, or topic…",
  "Find your next course…",
];

const responseMessage = (reason: unknown) =>
  (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
  (reason instanceof Error ? reason.message : "Unable to load courses.");

const currentRole = () => {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "{}").role as string | undefined;
  } catch {
    return undefined;
  }
};

const setImageFallback = (event: SyntheticEvent<HTMLImageElement>) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = COURSE_PLACEHOLDER;
};

function CategoryGlyph({ name, className }: { name: string; className?: string }) {
  const normalized = name.toLowerCase();
  const Icon: LucideIcon =
    /artificial intelligence|machine learning|data science|ai/.test(normalized)
      ? BrainCircuit
      : /database|sql/.test(normalized)
        ? Database
        : /devops|cloud/.test(normalized)
          ? Cloud
          : /web|full stack|programming|javascript|python|java/.test(normalized)
            ? Code2
            : BookOpen;

  return <Icon aria-hidden="true" className={className} size={16} />;
}

interface CourseDetailsDialogProps {
  course: Course;
  role?: string;
  enrolled: boolean;
  cancelled: boolean;
  enrolling: boolean;
  error: string;
  onClose: () => void;
  onEnroll: () => void;
  onContinue: () => void;
}

function CourseDetailsDialog({
  course,
  role,
  enrolled,
  cancelled,
  enrolling,
  error,
  onClose,
  onEnroll,
  onContinue,
}: CourseDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-details-title"
      aria-describedby="course-details-description"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto max-h-[92vh] w-[min(100%-2rem,700px)] overflow-hidden rounded-[1.75rem] border border-white bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/45"
    >
      <div className="max-h-[92vh] overflow-y-auto">
        <div className="relative aspect-[16/7] overflow-hidden bg-indigo-50">
          <img
            src={course.thumbnail || COURSE_PLACEHOLDER}
            alt={`${course.title} course thumbnail`}
            onError={setImageFallback}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
          <span className="absolute bottom-4 left-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/90 px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-lg backdrop-blur">
            <CategoryGlyph name={course.category} />
            {course.category}
          </span>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close course details"
            className="absolute right-4 top-4 rounded-full border border-white/50 bg-white/90 p-2 text-slate-700 shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
                {course.difficulty}
              </span>
              {course.duration > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                  <Clock3 size={13} />
                  {course.duration} minutes
                </span>
              )}
            </div>
            <h2 id="course-details-title" className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {course.title}
            </h2>
            <p id="course-details-description" className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
              {course.description || course.shortDescription || "Course description not provided."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: "Modules", value: course.stats?.modules },
              { label: "Lessons", value: course.stats?.lessons },
              { label: "Active learners", value: course.stats?.activeEnrollments },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <p className="text-lg font-bold text-slate-900">{item.value ?? "—"}</p>
                <p className="mt-0.5 text-xs text-slate-500">{item.label}</p>
              </div>
            ))}
          </div>

          {course.instructor && (
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
              {course.instructor.profile?.avatar ? (
                <img
                  src={course.instructor.profile.avatar}
                  alt=""
                  onError={setImageFallback}
                  className="h-11 w-11 rounded-full object-cover"
                />
              ) : (
                <span className="grid h-11 w-11 place-items-center rounded-full bg-indigo-50 text-indigo-600">
                  <Users size={18} />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">Course instructor</p>
                <p className="truncate text-sm font-semibold text-slate-900">{course.instructor.name}</p>
              </div>
            </div>
          )}

          {course.learningObjectives && course.learningObjectives.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">What you’ll learn</h3>
              <ul className="mt-3 space-y-2">
                {course.learningObjectives.map((objective) => (
                  <li key={objective} className="flex gap-2.5 text-sm leading-5 text-slate-600">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-cyan-600" />
                    {objective}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {course.prerequisites && course.prerequisites.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">Prerequisites</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {course.prerequisites.map((prerequisite) => (
                  <li key={prerequisite} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                    {prerequisite}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Close
            </button>
            {role === "student" ? (
              enrolled ? (
                <button
                  type="button"
                  onClick={onContinue}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Continue learning <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onEnroll}
                  disabled={cancelled || enrolling}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enrolling ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                  {enrolling ? "Enrolling…" : cancelled ? "Previously enrolled" : "Enroll now"}
                </button>
              )
            ) : (
              <p className="self-center text-xs text-slate-500">Sign in as a student to enroll in this course.</p>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function AvailableCourses() {
  const role = currentRole();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") || "";
  const setSearch = (value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set("q", value);
        else next.delete("q");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  const searchPlaceholder = useTypewriterText(categoryPlaceholderPrompts);
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState<"" | Course["difficulty"]>("");
  const [sort, setSort] = useState<"newest" | "oldest" | "title" | "popular">("newest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CourseSearchResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [cancelledIds, setCancelledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    let current = true;
    getCategories({ page: 1, limit: 50, isActive: "true" })
      .then((result) => {
        if (current) setCategories(result.categories);
      })
      .catch((reason: unknown) => {
        if (current) setCategoryError(responseMessage(reason));
      });
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    let current = true;
    const query = search.trim();
    const timer = window.setTimeout(async () => {
      if (query.length === 1) {
        setError("");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const result = await searchCourses({
          q: query || undefined,
          page,
          limit: PAGE_SIZE,
          category: category || undefined,
          difficulty: difficulty || undefined,
          sort,
        });
        if (current) setData(result);
      } catch (reason) {
        if (current) setError(responseMessage(reason));
      } finally {
        if (current) setLoading(false);
      }
    }, query.length >= 2 ? 250 : 0);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [category, difficulty, page, search, sort]);

  useEffect(() => {
    if (role !== "student") return;
    let current = true;
    getMyEnrollments()
      .then((enrollments) => {
        if (!current) return;
        setEnrolledIds(
          new Set(
            enrollments
              .filter((item) => item.status === "active" || item.status === "completed")
              .map((item) => item.course?._id)
              .filter((id): id is string => Boolean(id)),
          ),
        );
        setCancelledIds(
          new Set(
            enrollments
              .filter((item) => item.status === "cancelled")
              .map((item) => item.course?._id)
              .filter((id): id is string => Boolean(id)),
          ),
        );
      })
      .catch((reason: unknown) => {
        if (current) setError(`Could not check your enrollment status: ${responseMessage(reason)}`);
      });
    return () => {
      current = false;
    };
  }, [role]);

  const setFilter = (change: () => void) => {
    change();
    setPage(1);
  };

  const handleEnroll = async (courseId: string) => {
    setEnrollingId(courseId);
    setError("");
    setSuccessMessage("");
    try {
      const result = await enrollInCourse(courseId);
      setEnrolledIds((old) => new Set(old).add(courseId));
      setSuccessMessage(result.message || "Successfully enrolled in the course.");
    } catch (reason) {
      setError(responseMessage(reason));
    } finally {
      setEnrollingId(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setDifficulty("");
    setSort("newest");
    setPage(1);
  };

  const closeCourseDetails = useCallback(() => setSelectedCourse(null), []);
  const courses = data?.results || [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, data?.pagination.totalPages || 1);
  const queryTooShort = search.trim().length === 1;
  const categoryNames = Array.from(
    new Set([...categories.map((item) => item.name), ...(data?.filters.categories || [])]),
  );
  const quickCategories = categoryNames.slice(0, 10);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-700 via-indigo-600 to-cyan-600 p-6 text-white shadow-[0_24px_60px_rgba(45,55,150,0.2)] sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-40 [background-image:radial-gradient(circle_at_70%_15%,rgba(255,255,255,.5),transparent_28%),linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:auto,38px_38px,38px_38px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="pointer-events-none absolute -right-24 -top-36 -z-10 h-80 w-80 rounded-full bg-cyan-300/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-44 left-1/3 -z-10 h-80 w-80 rounded-full bg-indigo-300/30 blur-3xl" />

        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3 py-1.5 text-xs font-semibold text-white/95 shadow-sm backdrop-blur-md">
              <Sparkles size={14} />
              Explore &amp; learn
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.7rem]">
              Discover your next course
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-50 sm:text-base">
              Explore published courses from LearnSphere instructors and find a learning path that fits your goals.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-2 text-xs font-medium text-white/95 backdrop-blur">
                <BookOpen size={15} />
                {loading ? "Updating courses…" : `${total} available courses`}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-2 text-xs font-medium text-white/95 backdrop-blur">
                <GraduationCap size={15} />
                {categoryNames.length} topic areas
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-2 text-xs font-medium text-white/95 backdrop-blur">
                <BrainCircuit size={15} />
                AI study support
              </span>
            </div>
          </div>

          <div className="relative mx-auto grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-2 lg:min-h-56 lg:block">
            <article className="rounded-2xl border border-white/30 bg-white/15 p-4 shadow-[0_18px_45px_rgba(28,36,111,.16)] backdrop-blur-lg sm:rotate-[-2deg] lg:absolute lg:left-0 lg:top-1 lg:w-[56%]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/20 text-cyan-100">
                  <BrainCircuit size={21} />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">Build your skills</p>
                  <h2 className="mt-0.5 text-sm font-semibold">Machine learning</h2>
                </div>
              </div>
              <div className="mt-4 flex gap-1.5" aria-hidden="true">
                <span className="h-1.5 w-1/3 rounded-full bg-white/85" />
                <span className="h-1.5 w-1/3 rounded-full bg-white/45" />
                <span className="h-1.5 w-1/3 rounded-full bg-white/25" />
              </div>
              <p className="mt-2 text-[11px] text-white/75">Practice concepts at your own pace.</p>
            </article>
            <article className="rounded-2xl border border-white/30 bg-indigo-950/20 p-4 shadow-[0_18px_45px_rgba(28,36,111,.16)] backdrop-blur-lg sm:translate-y-5 sm:rotate-[2deg] lg:absolute lg:bottom-0 lg:right-0 lg:w-[56%]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300/20 text-cyan-100">
                  <Sparkles size={20} />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">Learn with context</p>
                  <h2 className="mt-0.5 text-sm font-semibold">Generative AI</h2>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[11px] text-white/80">
                <span className="h-2 w-2 rounded-full bg-cyan-200 shadow-[0_0_10px_rgba(165,243,252,.9)]" />
                Study support when you need it
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-[0_8px_26px_rgba(15,23,42,.04)] sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-indigo-600">Course catalog</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">Find your course</h2>
            <p className="mt-1 text-sm text-slate-500">
              Search by subject, course title, instructor, or learning goal.
            </p>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!search && !category && !difficulty && sort === "newest"}
            className="w-fit rounded-lg px-2 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
          >
            Clear filters
          </button>
        </div>

        {quickCategories.length > 0 && (
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Browse by category">
            <button
              type="button"
              onClick={() => setFilter(() => setCategory(""))}
              aria-pressed={!category}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                !category
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60"
              }`}
            >
              <BookOpen size={15} />
              All topics
            </button>
            {quickCategories.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setFilter(() => setCategory(category === name ? "" : name))}
                aria-pressed={category === name}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  category === name
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60"
                }`}
              >
                <CategoryGlyph name={name} />
                {name}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.4fr)_repeat(3,minmax(140px,.75fr))]">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <span className="sr-only">Search courses or instructors</span>
            <input
              value={search}
              onChange={(event) => setFilter(() => setSearch(event.target.value))}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setFilter(() => setSearch(""))}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <X size={15} />
              </button>
            )}
          </label>

          <label className="sr-only" htmlFor="course-category">Filter by category</label>
          <select
            id="course-category"
            value={category}
            onChange={(event) => setFilter(() => setCategory(event.target.value))}
            className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          >
            <option value="">All categories</option>
            {categoryNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <label className="sr-only" htmlFor="course-difficulty">Filter by difficulty</label>
          <select
            id="course-difficulty"
            value={difficulty}
            onChange={(event) =>
              setFilter(() => setDifficulty(event.target.value as typeof difficulty))
            }
            className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm capitalize text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          >
            <option value="">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <label className="text-xs font-medium text-slate-500 sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Sort courses</span>
            <select
              aria-label="Sort courses"
              value={sort}
              onChange={(event) => setFilter(() => setSort(event.target.value as typeof sort))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            >
              <option value="newest">Newest</option>
              <option value="popular">Most popular</option>
              <option value="oldest">Oldest</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        </div>
      </section>

      {categoryError && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Course categories could not be loaded: {categoryError}
        </p>
      )}
      {error && !selectedCourse && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}
      {successMessage && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {successMessage}
        </p>
      )}

      <section aria-labelledby="available-courses-heading">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="available-courses-heading" className="text-xl font-bold tracking-tight text-slate-900">
              Available courses
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {queryTooShort
                ? "Enter at least 2 characters to search."
                : `Showing ${courses.length} of ${total} courses · Page ${page} of ${totalPages}`}
            </p>
          </div>
          {loading && (
            <span role="status" className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600">
              <LoaderCircle size={14} className="animate-spin" />
              Updating courses…
            </span>
          )}
        </div>

        {loading && courses.length === 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="aspect-video animate-pulse bg-slate-100" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="mt-5 h-10 animate-pulse rounded-xl bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : queryTooShort ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
            Add one more character to search the course catalog.
          </div>
        ) : !loading && !error && courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <BookOpen size={36} className="mx-auto text-indigo-500" />
            <h3 className="mt-4 font-semibold text-slate-800">No matching courses</h3>
            <p className="mt-1 text-sm text-slate-500">Try another search or clear a filter.</p>
          </div>
        ) : (
          courses.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const enrolled = enrolledIds.has(course._id);
                const cancelled = cancelledIds.has(course._id);
                return (
                  <article
                    key={course._id}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_5px_18px_rgba(15,23,42,.035)] transition duration-300 hover:-translate-y-1 hover:border-indigo-100 hover:shadow-[0_20px_42px_rgba(44,52,100,.11)]"
                  >
                    <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-indigo-50 to-cyan-50">
                      <img
                        src={course.thumbnail || COURSE_PLACEHOLDER}
                        alt={`${course.title} course thumbnail`}
                        loading="lazy"
                        onError={setImageFallback}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 truncate rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur">
                        <CategoryGlyph name={course.category} />
                        <span className="truncate">{course.category}</span>
                      </span>
                      {enrolled && (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 shadow-sm">
                          <CheckCircle2 size={13} />
                          Enrolled
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="line-clamp-1 text-lg font-bold tracking-tight text-slate-900">
                        {course.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
                        {course.shortDescription || course.description || "No description available."}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
                          {course.difficulty}
                        </span>
                        {course.duration > 0 && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                            <Clock3 size={12} />
                            {course.duration} min
                          </span>
                        )}
                        {typeof course.stats?.modules === "number" && (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                            {course.stats.modules} modules
                          </span>
                        )}
                        {typeof course.stats?.lessons === "number" && (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                            {course.stats.lessons} lessons
                          </span>
                        )}
                      </div>

                      {course.instructor && (
                        <div className="mt-4 flex min-w-0 items-center gap-2.5">
                          {course.instructor.profile?.avatar ? (
                            <img
                              src={course.instructor.profile.avatar}
                              alt=""
                              loading="lazy"
                              onError={setImageFallback}
                              className="h-8 w-8 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600">
                              <Users size={15} />
                            </span>
                          )}
                          <span className="truncate text-sm font-medium text-slate-600">
                            {course.instructor.name}
                          </span>
                          {typeof course.stats?.activeEnrollments === "number" && course.stats.activeEnrollments > 0 && (
                            <span className="ml-auto shrink-0 text-[11px] text-slate-400">
                              {course.stats.activeEnrollments} learners
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-auto flex gap-2 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() => setSelectedCourse(course)}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          <Eye size={15} />
                          Details
                        </button>
                        {role === "student" ? (
                          enrolled ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/student/courses/${course._id}`)}
                              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                            >
                              Continue <ArrowRight size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleEnroll(course._id)}
                              disabled={cancelled || enrollingId !== null}
                              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:bg-slate-300 disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
                            >
                              {enrollingId === course._id ? (
                                <LoaderCircle size={15} className="animate-spin" />
                              ) : (
                                <>{cancelled ? "Previously enrolled" : "Enroll now"} <ArrowRight size={15} /></>
                              )}
                              {enrollingId === course._id && "Enrolling…"}
                            </button>
                          )
                        ) : (
                          <p className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-slate-50 px-2 text-center text-xs text-slate-500">
                            Student enrollment available
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        )}

        {!loading && !queryTooShort && totalPages > 1 && (
          <nav
            aria-label="Course search pages"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
          >
            <p className="text-sm text-slate-500">
              Showing {courses.length} of {total} courses
            </p>
            <div className="flex items-center gap-2">
              <span className="mr-1 text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </nav>
        )}
      </section>

      {selectedCourse && (
        <CourseDetailsDialog
          course={selectedCourse}
          role={role}
          enrolled={enrolledIds.has(selectedCourse._id)}
          cancelled={cancelledIds.has(selectedCourse._id)}
          enrolling={enrollingId === selectedCourse._id}
          error={error}
          onClose={closeCourseDetails}
          onEnroll={() => void handleEnroll(selectedCourse._id)}
          onContinue={() => navigate(`/student/courses/${selectedCourse._id}`)}
        />
      )}
    </div>
  );
}
