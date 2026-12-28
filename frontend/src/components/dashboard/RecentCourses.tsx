
import { Link } from "react-router-dom";
import { BookOpen, ArrowRight } from "lucide-react";

import CourseCard from "./CourseCard";

import type { Enrollment } from "../../services/enrollment.service";
import type { CourseProgress } from "../../services/progress.service";

interface RecentCoursesProps {
  enrollments: Enrollment[];
  progressMap: Record<string, CourseProgress>;
  loading?: boolean;
}

function RecentCourses({
  enrollments,
  progressMap,
  loading = false,
}: RecentCoursesProps) {
  const recentEnrollments = [...enrollments]
    .sort((a, b) => {
      const aAccess = progressMap[a.course._id]?.lastAccessedAt;
      const bAccess = progressMap[b.course._id]?.lastAccessedAt;
      if (aAccess && bAccess) {
        return new Date(bAccess).getTime() - new Date(aAccess).getTime();
      }
      if (aAccess) return -1;
      if (bAccess) return 1;
      return new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime();
    })
    .slice(0, 3);

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Continue Learning
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pick up where you left off.
          </p>
        </div>

        <Link
          to="/student/my-courses"
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View All Courses
          <ArrowRight size={16} />
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : recentEnrollments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BookOpen size={27} />
          </div>

          <h3 className="mt-4 font-semibold text-slate-800">
            No enrolled courses yet
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Explore available courses and start your learning journey.
          </p>

          <Link
            to="/student/courses"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Courses
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {recentEnrollments.map((enrollment) => {
            const course = enrollment.course;
            const progress = progressMap[course._id];

            return (
              <CourseCard
                key={enrollment._id}
                courseId={course._id}
                title={course.title}
                description={course.shortDescription || course.description}
                thumbnail={course.thumbnail}
                category={course.category}
                difficulty={course.difficulty}
                completedLessons={progress?.completedLessons ?? 0}
                totalLessons={progress?.totalLessons ?? 0}
                lastAccessedLesson={progress?.lastAccessedLesson?.title}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

export default RecentCourses;
