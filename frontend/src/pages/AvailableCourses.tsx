
import { useEffect, useState } from "react";
import {
  getAvailableCourses,
  type Course,
} from "../services/course.service";
import {
  enrollInCourse,
  checkCourseEnrollment,
} from "../services/enrollment.service";

function AvailableCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(
    new Set()
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAvailableCourses();
        const availableCourses = response.data || [];

        setCourses(availableCourses);

        // Check enrollment status for each course
        const enrollmentResults = await Promise.allSettled(
          availableCourses.map((course) =>
            checkCourseEnrollment(course._id)
          )
        );

        const enrolledIds = new Set<string>();

        enrollmentResults.forEach((result, index) => {
          if (
            result.status === "fulfilled" &&
            result.value.isEnrolled
          ) {
            enrolledIds.add(availableCourses[index]._id);
          }
        });

        setEnrolledCourseIds(enrolledIds);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Unable to load available courses.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const handleEnroll = async (courseId: string) => {
    try {
      setEnrollingId(courseId);
      setError("");
      setSuccessMessage("");

      const response = await enrollInCourse(courseId);

      setEnrolledCourseIds((previousIds) => {
        const updatedIds = new Set(previousIds);
        updatedIds.add(courseId);
        return updatedIds;
      });

      setSuccessMessage(
        response.message || "Successfully enrolled in the course."
      );
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to enroll in this course.");
      }
    } finally {
      setEnrollingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-600">Loading available courses...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Available Courses
          </h1>
          <p className="mt-2 text-slate-600">
            Explore courses and start your learning journey.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700"
          >
            {successMessage}
          </div>
        )}

        {courses.length === 0 && !error && (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              No courses available
            </h2>
            <p className="mt-2 text-slate-500">
              Published courses will appear here.
            </p>
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const isEnrolled = enrolledCourseIds.has(course._id);

            return (
              <div
                key={course._id}
                className="overflow-hidden rounded-xl bg-white shadow-sm"
              >
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-slate-200 text-slate-500">
                    Course Image
                  </div>
                )}

                <div className="p-5">
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                    {course.category}
                  </span>

                  <h2 className="mt-3 text-xl font-bold text-slate-900">
                    {course.title}
                  </h2>

                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">
                    {course.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                      {course.difficulty}
                    </span>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                      {course.duration} minutes
                    </span>
                  </div>

                  {course.instructor && (
                    <p className="mt-3 text-sm text-slate-500">
                      Instructor: {course.instructor.name}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => handleEnroll(course._id)}
                    disabled={isEnrolled || enrollingId !== null}
                    className={`mt-5 w-full rounded-lg px-4 py-3 font-semibold text-white ${
                      isEnrolled
                        ? "cursor-not-allowed bg-green-600"
                        : "bg-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    }`}
                  >
                    {isEnrolled
                      ? "Already Enrolled"
                      : enrollingId === course._id
                      ? "Enrolling..."
                      : "Enroll Now"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default AvailableCourses;
