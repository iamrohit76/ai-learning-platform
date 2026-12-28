import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  UserRound,
} from "lucide-react";
import { enrollInCourse, getMyEnrollments, type Enrollment } from "../services/enrollment.service";
import { getCourseProgress, type CourseProgress } from "../services/progress.service";
import {
  getCourseDetails,
  getPublishedCourseCurriculum,
  type Course,
  type PublishedCurriculum,
} from "../services/course.service";
import { getCourseMaterials, type LearningMaterial } from "../services/material.service";

const COURSE_PLACEHOLDER = "/course-placeholder.svg";

const messageFor = (reason: unknown) =>
  (reason as { response?: { data?: { message?: string } } }).response?.data?.message ||
  (reason instanceof Error ? reason.message : "Unable to load course details.");

const setImageFallback = (event: SyntheticEvent<HTMLImageElement>) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = COURSE_PLACEHOLDER;
};

export default function StudentCourseDetail() {
  const { courseId = "" } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [curriculum, setCurriculum] = useState<PublishedCurriculum | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [courseResponse, curriculumData, enrollments] = await Promise.all([
        getCourseDetails(courseId),
        getPublishedCourseCurriculum(courseId),
        getMyEnrollments(),
      ]);
      const matchingEnrollment =
        enrollments.find((item) => item.course?._id === courseId) || null;
      setCourse(courseResponse.data);
      setCurriculum(curriculumData);
      setEnrollment(matchingEnrollment);
      if (matchingEnrollment && ["active", "completed"].includes(matchingEnrollment.status)) {
        const [courseProgress, courseMaterials] = await Promise.all([
          getCourseProgress(courseId),
          getCourseMaterials(courseId),
        ]);
        setProgress(courseProgress);
        setMaterials(courseMaterials);
      } else {
        setProgress(null);
        setMaterials([]);
      }
    } catch (reason) {
      setError(messageFor(reason));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const handleEnroll = async () => {
    if (!courseId || enrolling) return;
    setEnrolling(true);
    setError("");
    try {
      await enrollInCourse(courseId);
      await load();
    } catch (reason) {
      setError(messageFor(reason));
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-3 text-sm text-slate-500">
        <LoaderCircle className="animate-spin text-indigo-600" />
        Loading course…
      </div>
    );
  }

  if (!course || !curriculum) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p role="alert" className="text-sm text-rose-800">
          {error || "This course is unavailable."}
        </p>
        <Link
          to="/student/courses"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700"
        >
          <ArrowLeft size={16} />
          Back to courses
        </Link>
      </section>
    );
  }

  const activeEnrollment =
    enrollment && ["active", "completed"].includes(enrollment.status);
  const totalLessons = curriculum.modules.reduce(
    (total, module) => total + module.lessons.length,
    0
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link
        to="/student/courses"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-700"
      >
        <ArrowLeft size={16} />
        Explore courses
      </Link>
      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <img
          src={course.thumbnail || COURSE_PLACEHOLDER}
          alt={`${course.title} course banner`}
          onError={setImageFallback}
          className="h-52 w-full object-cover sm:h-72"
        />
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {course.category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">
                {course.difficulty}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
              {course.title}
            </h1>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
              {course.description || "No course description is available."}
            </p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
              {course.duration > 0 && (
                <span className="inline-flex items-center gap-2">
                  <Clock3 size={16} />
                  {course.duration} minutes
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <BookOpen size={16} />
                {curriculum.modules.length} modules · {totalLessons} lessons
              </span>
            </div>
            {course.instructor && (
              <div className="mt-6 flex items-center gap-3">
                {course.instructor.profile?.avatar ? (
                  <img
                    src={course.instructor.profile.avatar}
                    alt=""
                    loading="lazy"
                    onError={setImageFallback}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                    <UserRound size={22} />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Instructor
                  </p>
                  <p className="font-semibold text-slate-800">{course.instructor.name}</p>
                  {course.instructor.profile?.bio && (
                    <p className="mt-1 line-clamp-2 max-w-xl text-sm text-slate-500">
                      {course.instructor.profile.bio}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
          <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
            {activeEnrollment ? (
              <>
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 size={18} />
                  {enrollment?.status === "completed" ? "Course completed" : "You’re enrolled"}
                </div>
                <p className="mt-4 flex justify-between text-sm">
                  <span className="text-slate-500">Course progress</span>
                  <strong className="text-indigo-700">
                    {progress ? `${progress.percentage}%` : "—"}
                  </strong>
                </p>
                {progress && (
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
                    role="progressbar"
                    aria-label="Course progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.percentage}
                  >
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                )}
                <Link
                  to={`/student/learn/${courseId}`}
                  className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Continue learning
                  <ArrowRight size={16} />
                </Link>
              </>
            ) : enrollment?.status === "cancelled" ? (
              <>
                <p className="text-sm font-semibold text-slate-800">Enrollment unavailable</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  This account was previously enrolled. Please contact the platform administrator
                  to restore access.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-slate-800">Start learning today</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Enroll to access lessons, learning materials, progress tracking, and assessments.
                </p>
                <button
                  type="button"
                  onClick={() => void handleEnroll()}
                  disabled={enrolling}
                  className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {enrolling ? "Enrolling…" : "Enroll now"}
                </button>
              </>
            )}
          </aside>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {course.learningObjectives && course.learningObjectives.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-bold text-slate-900">What you’ll learn</h2>
            <ul className="mt-4 space-y-3">
              {course.learningObjectives.map((objective) => (
                <li key={objective} className="flex gap-3 text-sm leading-6 text-slate-600">
                  <CheckCircle2 size={17} className="mt-1 shrink-0 text-emerald-600" />
                  {objective}
                </li>
              ))}
            </ul>
          </section>
        )}
        {course.prerequisites && course.prerequisites.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-bold text-slate-900">Prerequisites</h2>
            <ul className="mt-4 space-y-3">
              {course.prerequisites.map((prerequisite) => (
                <li key={prerequisite} className="flex gap-3 text-sm leading-6 text-slate-600">
                  <CheckCircle2 size={17} className="mt-1 shrink-0 text-indigo-500" />
                  {prerequisite}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {activeEnrollment && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-bold text-slate-900">Learning materials</h2>
          {materials.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              No published course materials are available yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {materials.map((material) => (
                <li
                  key={material._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                      <FileText size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {material.title}
                      </p>
                      <p className="text-xs uppercase text-slate-400">{material.fileType}</p>
                    </div>
                  </div>
                  <a
                    href={material.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                  >
                    Open material
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Course curriculum</h2>
            <p className="mt-1 text-sm text-slate-500">Published modules and lessons in this course.</p>
          </div>
          <span className="text-sm text-slate-500">{totalLessons} lessons</span>
        </div>
        {curriculum.modules.length === 0 ? (
          <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
            The instructor has not published course modules yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {curriculum.modules.map((module, moduleIndex) => (
              <article key={module._id} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {moduleIndex + 1}. {module.title}
                    </h3>
                    {module.description && (
                      <p className="mt-1 text-sm text-slate-500">{module.description}</p>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">{module.lessons.length} lessons</span>
                </div>
                <ol className="divide-y divide-slate-100">
                  {module.lessons.map((lesson, lessonIndex) => (
                    <li
                      key={lesson._id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">
                          {moduleIndex + 1}.{lessonIndex + 1} {lesson.title}
                        </p>
                        {lesson.description && (
                          <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                            {lesson.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">
                        {lesson.duration} min
                      </span>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        )}
        {!activeEnrollment && !enrollment && (
          <button
            type="button"
            onClick={() => void handleEnroll()}
            disabled={enrolling}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {enrolling ? "Enrolling…" : "Enroll now"}
            <ArrowRight size={16} />
          </button>
        )}
      </section>
    </div>
  );
}
