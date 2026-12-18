
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getMyEnrollments,
  type Enrollment,
} from "../services/enrollment.service";

function MyCourses() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getMyEnrollments();
        setEnrollments(data);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Unable to load your courses.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-600">Loading your courses...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            My Courses
          </h1>
          <p className="mt-2 text-slate-600">
            View and manage the courses you have enrolled in.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!error && enrollments.length === 0 && (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              No enrolled courses yet
            </h2>
            <p className="mt-2 text-slate-500">
              Explore available courses and enroll to start learning.
            </p>
            <Link
              to="/available-courses"
              className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Explore Courses
            </Link>
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {enrollments.map((enrollment) => {
            const course = enrollment.course;

            if (!course) return null;

            return (
              <div
                key={enrollment._id}
                className="overflow-hidden rounded-xl bg-white shadow-sm"
              >
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="h-44 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-slate-200 text-slate-500">
                    Course Image
                  </div>
                )}

                <div className="p-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    {course.title}
                  </h2>

                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">
                    {course.description || "No description available."}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {course.difficulty && (
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs text-blue-700">
                        {course.difficulty}
                      </span>
                    )}

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        enrollment.status === "active"
                          ? "bg-green-100 text-green-700"
                          : enrollment.status === "completed"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {enrollment.status}
                    </span>
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    Enrolled on:{" "}
                    {new Date(enrollment.enrolledAt).toLocaleDateString()}
                  </p>

                  {enrollment.status !== "cancelled" && (
                    <Link
                      to={`/courses/${course._id}/learn`}
                      className="mt-5 block w-full rounded-lg bg-blue-600 px-4 py-3 text-center font-semibold text-white hover:bg-blue-700"
                    >
                      Start Learning →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default MyCourses;
