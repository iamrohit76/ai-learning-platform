
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { getCourseDetails, type Course } from "../services/course.service";
import {
  getModulesByCourse,
  type CourseModule,
} from "../services/module.service";
import {
  getLessonsByModule,
  getLessonById,
  type Lesson,
} from "../services/lesson.service";
import {
  getCourseProgress,
  getLessonProgress,
  markLessonCompleted,
  type CourseProgress,
  type LessonProgress,
} from "../services/progress.service";

function CourseLearning() {
  const { courseId } = useParams<{ courseId: string }>();

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [error, setError] = useState("");
  const [completing, setCompleting] = useState(false);
  const [expandedModule, setExpandedModule] = useState<string | null>(null);

  const getLessonModuleId = (lesson: Lesson) =>
    typeof lesson.module === "string"
      ? lesson.module
      : (lesson.module as unknown as { _id: string })._id;

  const isLessonCompleted = (lessonId: string) =>
    lessonProgress.some(
      (item) =>
        item.lesson?._id === lessonId && item.isCompleted
    );

  const loadLearningData = async () => {
    if (!courseId) {
      setError("Course ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [courseResponse, moduleData, courseProgress, progressData] =
        await Promise.all([
          getCourseDetails(courseId),
          getModulesByCourse(courseId),
          getCourseProgress(courseId),
          getLessonProgress(courseId),
        ]);

      const lessonGroups = await Promise.all(
        moduleData.map((module) => getLessonsByModule(module._id))
      );

      const allLessons = lessonGroups.flat();

      setCourse(courseResponse.data);
      setModules(moduleData);
      setProgress(courseProgress);
      setLessonProgress(progressData);
      setLessons(allLessons);

      if (moduleData.length > 0) {
        const firstIncompleteLesson = allLessons.find(
          (lesson) =>
            !progressData.some(
              (item) =>
                item.lesson?._id === lesson._id && item.isCompleted
            )
        );

        const initialLesson = firstIncompleteLesson || allLessons[0];

        if (initialLesson) {
          setExpandedModule(getLessonModuleId(initialLesson));

          const fullLesson = await getLessonById(initialLesson._id);
          setSelectedLesson(fullLesson);
        }
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load course content."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLearningData();
  }, [courseId]);

  const toggleModule = (moduleId: string) => {
    setExpandedModule((previous) =>
      previous === moduleId ? null : moduleId
    );
  };

  const handleSelectLesson = async (lesson: Lesson) => {
    try {
      setLessonLoading(true);
      setError("");

      const fullLesson = await getLessonById(lesson._id);
      setSelectedLesson(fullLesson);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to open lesson."
      );
    } finally {
      setLessonLoading(false);
    }
  };

  const handleCompleteLesson = async () => {
    if (!selectedLesson || !courseId) return;

    try {
      setCompleting(true);
      setError("");

      await markLessonCompleted(selectedLesson._id);

      const [courseProgress, progressData] = await Promise.all([
        getCourseProgress(courseId),
        getLessonProgress(courseId),
      ]);

      setProgress(courseProgress);
      setLessonProgress(progressData);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update lesson progress."
      );
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-600">Loading your learning space...</p>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="p-8 text-center text-red-600">
        {error}
        <div className="mt-4">
          <Link to="/my-courses" className="text-blue-600 underline">
            Back to My Courses
          </Link>
        </div>
      </div>
    );
  }

  if (!course) return null;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white px-6 py-5 shadow-sm">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/my-courses"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to My Courses
          </Link>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            {course.title}
          </h1>

          <p className="mt-2 text-slate-600">{course.description}</p>

          <div className="mt-5">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-medium text-slate-700">
                Course Progress
              </span>
              <span className="font-semibold text-blue-600">
                {progress?.percentage ?? 0}%
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${progress?.percentage ?? 0}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-500">
              {progress?.completedLessons ?? 0} of{" "}
              {progress?.totalLessons ?? 0} lessons completed
            </p>
          </div>

          {progress?.isCompleted && (
            <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4">
              <h2 className="font-bold text-green-800">
                Congratulations! Course Completed 🎉
              </h2>
              <p className="mt-1 text-sm text-green-700">
                You have successfully completed all lessons in this course.
              </p>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-3">
        <section className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Course Content
          </h2>

          {modules.length === 0 && (
            <p className="text-sm text-slate-500">
              No modules available.
            </p>
          )}

          <div className="space-y-3">
            {modules.map((module) => {
              const moduleLessons = lessons.filter(
                (lesson) => getLessonModuleId(lesson) === module._id
              );

              const completedCount = moduleLessons.filter((lesson) =>
                isLessonCompleted(lesson._id)
              ).length;

              return (
                <div
                  key={module._id}
                  className="overflow-hidden rounded-lg border border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => toggleModule(module._id)}
                    className="flex w-full items-center justify-between bg-slate-50 p-4 text-left hover:bg-slate-100"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {module.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {completedCount} / {moduleLessons.length} lessons completed
                      </p>
                    </div>

                    <span className="text-lg">
                      {expandedModule === module._id ? "−" : "+"}
                    </span>
                  </button>

                  {expandedModule === module._id && (
                    <div className="space-y-2 p-3">
                      {moduleLessons.length === 0 && (
                        <p className="p-2 text-sm text-slate-500">
                          No lessons available.
                        </p>
                      )}

                      {moduleLessons.map((lesson) => {
                        const completed = isLessonCompleted(lesson._id);

                        return (
                          <button
                            key={lesson._id}
                            type="button"
                            onClick={() => handleSelectLesson(lesson)}
                            className={`flex w-full items-center justify-between rounded-lg p-3 text-left text-sm ${
                              selectedLesson?._id === lesson._id
                                ? "bg-blue-50 text-blue-700"
                                : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <span>
                              <span className="block font-medium">
                                {lesson.title}
                              </span>
                              <span className="mt-1 block text-xs text-slate-400">
                                {lesson.duration} minutes
                              </span>
                            </span>

                            <span
                              className={
                                completed
                                  ? "font-semibold text-green-600"
                                  : "text-slate-400"
                              }
                            >
                              {completed ? "Completed ✓" : "Not completed ○"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm lg:col-span-2">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {lessonLoading ? (
            <div className="flex min-h-80 items-center justify-center text-slate-500">
              Loading lesson...
            </div>
          ) : selectedLesson ? (
            <>
              <h2 className="text-2xl font-bold text-slate-900">
                {selectedLesson.title}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Duration: {selectedLesson.duration} minutes
              </p>

              {selectedLesson.videoUrl && (
                <div className="mt-6 aspect-video overflow-hidden rounded-xl bg-black">
                  <video
                    src={selectedLesson.videoUrl}
                    controls
                    className="h-full w-full"
                  >
                    Your browser does not support video playback.
                  </video>
                </div>
              )}

              {selectedLesson.content && (
                <article className="mt-6 whitespace-pre-wrap leading-7 text-slate-700">
                  {selectedLesson.content}
                </article>
              )}

              <button
                type="button"
                onClick={handleCompleteLesson}
                disabled={
                  completing || isLessonCompleted(selectedLesson._id)
                }
                className="mt-8 rounded-lg bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLessonCompleted(selectedLesson._id)
                  ? "Lesson Completed ✓"
                  : completing
                  ? "Saving Progress..."
                  : "Mark as Completed"}
              </button>
            </>
          ) : (
            <div className="flex min-h-80 items-center justify-center text-center">
              <div>
                <h2 className="text-xl font-semibold text-slate-800">
                  Welcome to your learning space
                </h2>
                <p className="mt-2 text-slate-500">
                  Select a lesson from the course content to start learning.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default CourseLearning;
