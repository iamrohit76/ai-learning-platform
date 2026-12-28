
import { BookOpen, Clock, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface CourseCardProps {
  courseId: string;
  title: string;
  description?: string;
  thumbnail?: string;
  category?: string;
  difficulty?: string;
  completedLessons?: number;
  totalLessons?: number;
  lastAccessedLesson?: string;
}

function CourseCard({
  courseId,
  title,
  description,
  thumbnail,
  category,
  difficulty,
  completedLessons = 0,
  totalLessons = 0,
  lastAccessedLesson,
}: CourseCardProps) {
  const navigate = useNavigate();

  const progress =
    totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
      {/* Course Thumbnail */}
      <div className="relative h-44 overflow-hidden bg-indigo-50">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={title}
            className="h-full w-full object-cover transition duration-300 hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-indigo-400">
            <BookOpen size={48} />
          </div>
        )}

        {category && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-indigo-700 shadow-sm">
            {category}
          </span>
        )}
      </div>

      {/* Course Details */}
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-medium capitalize text-slate-500">
            {difficulty || "Course"}
          </span>

          <span className="text-xs font-semibold text-indigo-600">
            {totalLessons > 0 ? `${progress}% Complete` : "Progress unavailable"}
          </span>
        </div>

        <h3 className="line-clamp-1 text-lg font-bold text-slate-900">
          {title}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
          {description || "Continue learning and improve your skills."}
        </p>
        {lastAccessedLesson && (
          <p className="mt-2 truncate text-xs text-slate-500">
            Last lesson: {lastAccessedLesson}
          </p>
        )}

        {/* Progress */}
        <div className="mt-5">
          <div
            className="h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${title} progress`}
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Clock size={13} />
              {completedLessons} / {totalLessons} lessons
            </span>

            <span>{progress}%</span>
          </div>
        </div>

        {/* Action */}
        <button
          type="button"
          onClick={() => navigate(`/student/learn/${courseId}`)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Continue Learning
          <ArrowRight size={17} />
        </button>
      </div>
    </article>
  );
}

export default CourseCard;
