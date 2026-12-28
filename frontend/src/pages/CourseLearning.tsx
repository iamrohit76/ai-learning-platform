
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Circle,
  Clock3,
  Download,
  GraduationCap,
  NotebookPen,
  PlayCircle,
  Sparkles,
  FileText,
} from "lucide-react";
import { generateLessonSummary } from "../services/ai";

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
  recordLessonWatchTime,
  type CourseProgress,
  type LessonProgress,
} from "../services/progress.service";
import { getCourseMaterials, type LearningMaterial } from "../services/material.service";
import { LessonContent } from "../components/content/LessonContent";
import LessonVideo from "../components/content/LessonVideo";

type LessonTab = "overview" | "notes" | "resources" | "summary";

const ChatAnswer = lazy(() => import("../components/ChatAnswer"));

function LectureNotes({ content }: { content: string }) {
  return (
    <Suspense fallback={<p role="status">Formatting study notes…</p>}>
      <ChatAnswer content={content} explanation />
    </Suspense>
  );
}

function CourseLearning() {
  const { courseId, lessonId: routeLessonId } = useParams<{ courseId: string; lessonId?: string }>();
  const [initialLessonId] = useState(routeLessonId);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const autoSummaryLesson = useRef<string | null>(null);

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [watchTimeByLesson, setWatchTimeByLesson] = useState<Record<string, number>>({});
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [error, setError] = useState("");
  const [completing, setCompleting] = useState(false);
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{
    id: string; loading: boolean; summary?: string; error?: string; source?: "video" | "text";
  }>();
  const currentAnalysis = analysis?.id === selectedLesson?._id ? analysis : undefined;
  const summarizing = currentAnalysis?.loading;
  const summaryText = currentAnalysis?.summary;
  const summaryError = currentAnalysis?.error;
  const [activeTab, setActiveTab] = useState<LessonTab>("overview");
  const [notesByLesson, setNotesByLesson] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem("learnsphere-lesson-notes") || "{}") as Record<string, string>;
    } catch {
      return {};
    }
  });

  const handleWatchedSeconds = useCallback(async (seconds: number) => {
    if (!selectedLesson || seconds < 1) return;
    const lessonId = selectedLesson._id;
    const savedSeconds = lessonProgress.find((item) => item.lesson?._id === lessonId)?.watchedSeconds ?? 0;
    setWatchTimeByLesson((current) => ({
      ...current,
      [lessonId]: (current[lessonId] ?? savedSeconds) + seconds,
    }));
    try {
      const total = await recordLessonWatchTime(lessonId, seconds);
      if (selectedLesson?._id === lessonId) {
        setWatchTimeByLesson((current) => ({
          ...current,
          [lessonId]: Math.max(current[lessonId] ?? 0, total),
        }));
      }
    } catch {
      if (selectedLesson?._id === lessonId) {
        setError("Watch time could not be saved just now. Check your connection and continue watching.");
      }
    }
  }, [lessonProgress, selectedLesson]);

  const handleSummarizeLesson = useCallback(async () => {
    setActiveTab("summary");
    if (!selectedLesson) return;
    const id = selectedLesson._id;
    const request = { id, loading: true };
    setAnalysis(request);
    try {
      const result = await generateLessonSummary(id);
      setAnalysis(previous => previous === request ? { id, loading: false, ...result } : previous);
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
      setAnalysis(previous => previous === request
        ? { id, loading: false, error: msg || "Could not generate lesson summary right now." }
        : previous);
    }
  }, [selectedLesson]);

  const getLessonModuleId = (lesson: Lesson) =>
    typeof lesson.module === "string"
      ? lesson.module
      : (lesson.module as unknown as { _id: string })._id;

  const isLessonCompleted = (lessonId: string) =>
    lessonProgress.some(
      (item) => item.lesson?._id === lessonId && item.isCompleted
    );

  const loadLearningData = useCallback(async () => {
    if (!courseId) {
      setError("Course ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [courseResponse, moduleData, courseProgress, progressData, materialData] =
        await Promise.all([
          getCourseDetails(courseId),
          getModulesByCourse(courseId),
          getCourseProgress(courseId),
          getLessonProgress(courseId),
          getCourseMaterials(courseId),
        ]);

      const lessonGroups = await Promise.all(
        moduleData.map((module) => getLessonsByModule(module._id))
      );

      const allLessons = lessonGroups.flat();

      setCourse(courseResponse.data);
      setModules(moduleData);
      setProgress(courseProgress);
      setLessonProgress(progressData);
      setWatchTimeByLesson(Object.fromEntries(
        progressData.filter((item) => item.lesson?._id).map((item) => [item.lesson._id, item.watchedSeconds ?? 0] as const)
      ));
      setLessons(allLessons);
      setMaterials(materialData);

      if (moduleData.length > 0) {
        const requestedLesson = allLessons.find((lesson) => lesson._id === initialLessonId);
        const firstIncompleteLesson = allLessons.find(
          (lesson) =>
            !progressData.some(
              (item) =>
                item.lesson?._id === lesson._id && item.isCompleted
            )
        );

        const lastAccessedProgress = [...progressData]
          .filter((item) => item.lesson && allLessons.some((lesson) => lesson._id === item.lesson._id))
          .sort(
            (left, right) =>
              new Date(right.lastAccessedAt).getTime() -
              new Date(left.lastAccessedAt).getTime()
          );
        const lastAccessedLessonId = lastAccessedProgress[0]?.lesson?._id;
        const lastAccessedLesson = allLessons.find(
          (lesson) => lesson._id === lastAccessedLessonId
        );
        const initialLesson =
          requestedLesson ||
          lastAccessedLesson ||
          firstIncompleteLesson ||
          allLessons[0];

        if (initialLesson) {
          setExpandedModule(getLessonModuleId(initialLesson));
          const fullLesson = await getLessonById(initialLesson._id);
          setSelectedLesson(fullLesson);
        } else {
          setSelectedLesson(null);
        }
      } else {
        setSelectedLesson(null);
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
  }, [courseId, initialLessonId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadLearningData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadLearningData]);

  useEffect(() => {
    if (searchParams.get("summary") !== "1" || !selectedLesson) return;
    if (autoSummaryLesson.current === selectedLesson._id) return;
    autoSummaryLesson.current = selectedLesson._id;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("summary");
    setSearchParams(nextParams, { replace: true });
    void handleSummarizeLesson();
  }, [handleSummarizeLesson, searchParams, selectedLesson, setSearchParams]);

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
      setAnalysis(undefined);
      setActiveTab("overview");
      if (courseId) {
        navigate(`/student/learn/${courseId}/${lesson._id}`, { replace: true });
      }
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
      setWatchTimeByLesson(Object.fromEntries(
        progressData.filter((item) => item.lesson?._id).map((item) => [item.lesson._id, item.watchedSeconds ?? 0] as const)
      ));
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

  const completedCount = useMemo(
    () => lessonProgress.filter((item) => item.isCompleted).length,
    [lessonProgress]
  );
  const selectedLessonIndex = lessons.findIndex((lesson) => lesson._id === selectedLesson?._id);
  const nextIncompleteLesson = lessons.find((lesson) => !isLessonCompleted(lesson._id));
  const codeSnippet = selectedLesson?.content.match(/```(?:[\w+-]*)\n([\s\S]*?)```/)?.[1];
  const selectedModuleId = selectedLesson ? getLessonModuleId(selectedLesson) : null;
  const visibleMaterials = materials.filter((material) => {
    const materialLessonId = typeof material.lesson === "string" ? material.lesson : material.lesson?._id;
    const materialModuleId = typeof material.module === "string" ? material.module : material.module?._id;
    return !materialLessonId && !materialModuleId || materialLessonId === selectedLesson?._id || materialModuleId === selectedModuleId;
  });

  const percentage = Math.min(
    100,
    Math.max(0, progress?.percentage ?? 0)
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Preparing your learning space...
          </p>
        </div>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <div className="rounded-2xl bg-red-50 p-4 text-red-600">
          <BookOpen size={30} />
        </div>
        <p className="mt-4 font-semibold text-slate-800">{error}</p>
        <Link
        to="/student/my-courses"
          className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to My Courses
        </Link>
      </div>
    );
  }

  if (!course) return null;

  return (
    <div className="min-h-screen bg-slate-50 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:overflow-hidden">
      <header className="shrink-0 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="min-w-0">
            <Link to="/student/my-courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600">
              <ArrowLeft size={14} /> Back to My Courses
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700"><GraduationCap size={12} />Learning Workspace</span>
              <span className="text-[11px] text-slate-500">{modules.length} modules · {Math.round((course.duration || 0) / 60)} hrs</span>
            </div>
            <h1 className="mt-1 truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{course.title}</h1>
            {course.instructor?.name && <p className="mt-0.5 text-xs text-slate-500">{course.instructor.name}</p>}
          </div>

          <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 lg:max-w-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold text-slate-800">Your Progress</p>
              <p className="text-sm font-bold text-indigo-600">{percentage}%</p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all duration-500" style={{ width: `${percentage}%` }} />
            </div>
            <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[10px] text-slate-500">
              <span>{progress?.completedLessons ?? completedCount} of {progress?.totalLessons ?? lessons.length} lessons completed</span>
              <span className="text-indigo-600">Next: {nextIncompleteLesson?.title || "Course complete"}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Learning Area */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-4 sm:px-6 lg:h-full lg:min-h-0 lg:w-full lg:flex-1 lg:grid-cols-12 lg:overflow-hidden lg:px-8">
        {/* Course Content Sidebar */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Course Content
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {lessons.length} lessons · {Math.round((course.duration || 0) / 60)} hrs
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <BookOpen size={20} />
            </div>
          </div>

          {modules.length === 0 && (
            <div className="rounded-xl bg-slate-50 p-5 text-center">
              <BookOpen className="mx-auto text-slate-400" size={28} />
              <p className="mt-3 text-sm text-slate-500">
                No modules available.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {modules.map((module, index) => {
              const moduleLessons = lessons.filter(
                (lesson) => getLessonModuleId(lesson) === module._id
              );

              const moduleCompleted = moduleLessons.filter((lesson) =>
                isLessonCompleted(lesson._id)
              ).length;

              const isExpanded = expandedModule === module._id;

              return (
                <div
                  key={module._id}
                  className={`overflow-hidden rounded-xl border ${isExpanded ? "border-indigo-200" : "border-slate-200"}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleModule(module._id)}
                    className={`flex w-full items-center justify-between gap-3 p-3 text-left transition ${
                      isExpanded
                        ? "bg-indigo-50/70"
                        : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-sm font-bold text-indigo-700">
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {module.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {moduleCompleted}/{moduleLessons.length} completed
                        </p>
                      </div>
                    </div>

                    {isExpanded ? (
                      <ChevronDown size={18} className="shrink-0 text-slate-500" />
                    ) : (
                      <ChevronRight size={18} className="shrink-0 text-slate-500" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="space-y-1 border-t border-slate-100 p-2">
                      {moduleLessons.length === 0 && (
                        <p className="p-3 text-sm text-slate-500">
                          No lessons available.
                        </p>
                      )}

                      {moduleLessons.map((lesson) => {
                        const completed = isLessonCompleted(lesson._id);
                        const active = selectedLesson?._id === lesson._id;

                        return (
                          <button
                            key={lesson._id}
                            type="button"
                            onClick={() => handleSelectLesson(lesson)}
                            disabled={lessonLoading}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg border-l-[3px] p-2.5 text-left transition disabled:opacity-60 ${
                              active
                                ? "border-indigo-600 bg-indigo-50"
                                : "border-transparent hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {completed ? (
                                <CheckCircle2
                                  size={19}
                                  className="shrink-0 text-emerald-500"
                                />
                              ) : (
                                <Circle
                                  size={19}
                                  className={`shrink-0 ${
                                    active ? "text-indigo-600" : "text-slate-300"
                                  }`}
                                />
                              )}

                              <div className="min-w-0">
                                <p
                                  className={`truncate text-xs font-semibold ${
                                    active
                                      ? "text-indigo-700"
                                      : "text-slate-700"
                                  }`}
                                >
                                  {module.order}.{lesson.order} {lesson.title}
                                </p>
                                <span className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                                  <Clock3 size={12} />
                                  {((watchTimeByLesson[lesson._id] ?? 0) / 60).toFixed(1)} min watched
                                </span>
                              </div>
                            </div>

                            {active && (
                              <PlayCircle
                                size={18}
                                className="shrink-0 text-indigo-600"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Lesson Viewer */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-9 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:overscroll-contain">
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {lessonLoading ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
              <p className="mt-4 text-sm text-slate-500">
                Loading lesson...
              </p>
            </div>
          ) : selectedLesson ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"><PlayCircle size={13}/>Current Lesson</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500"><Clock3 size={13}/>{((watchTimeByLesson[selectedLesson._id] ?? 0) / 60).toFixed(1)} min watched</span>
              </div>
              <h2 className="mt-3 text-xl font-bold leading-tight text-slate-900 sm:text-2xl">{selectedLesson.title}</h2>

              <div className="mt-4">
                {selectedLesson.videoUrl ? (
                  <LessonVideo key={selectedLesson._id} title={selectedLesson.title} url={selectedLesson.videoUrl} onWatchedSeconds={handleWatchedSeconds} />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center">
                    <div className="rounded-full bg-white p-4 text-indigo-600 shadow-sm">
                      <BookOpen size={30} />
                    </div>
                    <p className="mt-3 font-semibold text-slate-700">
                      Reading Lesson
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Study the lesson content below.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <button type="button" onClick={() => void handleSummarizeLesson()} disabled={summarizing || (!selectedLesson.videoUrl && !selectedLesson.content)} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 px-3 py-2 text-xs font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-50"><Sparkles size={14}/>{summarizing ? "Generating summary…" : "AI Lesson Summary"}</button>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/student/ai-assistant?courseId=${course._id}&lessonId=${selectedLesson._id}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"><CircleHelp size={14}/>Ask AI</Link>
                  <button type="button" onClick={() => setActiveTab("notes")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"><NotebookPen size={14}/>Take Notes</button>
                  <button type="button" onClick={() => setActiveTab("resources")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"><Download size={14}/>Resources ({visibleMaterials.length})</button>
                </div>
              </div>
              <div role="tablist" aria-label="Lesson details" className="mt-3 flex gap-5 overflow-x-auto border-b border-slate-200 px-2">
                {(["overview", "notes", "resources", "summary"] as const).map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)} className={`shrink-0 border-b-2 px-1 py-3 text-xs font-semibold capitalize transition ${activeTab === tab ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>{tab === "summary" ? "AI Summary" : tab === "notes" ? "Lesson Notes" : tab}</button>)}
              </div>

              {selectedLesson.content && activeTab === "overview" && (
                <article className="mt-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen size={19} className="text-indigo-600" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Topics covered in this lesson
                      </h3>
                    </div>
                    {selectedLesson.content.trim().length >= 50 && (
                      <button
                        type="button"
                        disabled={summarizing}
                        onClick={() => void handleSummarizeLesson()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                      >
                        <Sparkles size={14} />
                        {summarizing ? "Summarizing…" : "AI Lesson Summary"}
                      </button>
                    )}
                  </div>

                  {summaryError && (
                    <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                      {summaryError}
                    </p>
                  )}

                  {summaryText && (
                    <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
                      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-indigo-700">
                        <Sparkles size={13} /> AI Summary
                      </p>
                      <LectureNotes content={summaryText} />
                    </div>
                  )}

                  <div className="rounded-xl bg-slate-50 p-5 text-sm sm:p-6 sm:text-base">
                    <LessonContent value={selectedLesson.content} />
                  </div>
                  {codeSnippet && <div className="mt-4"><p className="mb-2 text-xs font-bold text-slate-700">Code snippet preview</p><pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-5 text-slate-100"><code>{codeSnippet}</code></pre></div>}
                </article>
              )}

              {summaryError && !selectedLesson.content && activeTab === "overview" && (
                <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                  {summaryError}
                </p>
              )}

              {activeTab === "resources" && (visibleMaterials.length > 0 ? (
                <section className="mt-7 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5" aria-labelledby="course-resources-heading">
                  <h3 id="course-resources-heading" className="flex items-center gap-2 font-bold text-slate-900"><FileText size={18} className="text-indigo-600"/>Course resources</h3>
                  <ul className="mt-3 divide-y divide-slate-200">
                    {visibleMaterials.map((material) => <li key={material._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{material.title}</p><p className="mt-1 text-xs uppercase text-slate-500">{material.fileType} · {material.fileName}</p></div>
                      <a href={material.fileUrl} target={material.fileType === "pdf" ? "_blank" : undefined} rel={material.fileType === "pdf" ? "noreferrer" : undefined} download={material.fileType === "pdf" ? undefined : material.fileName} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">{material.fileType === "pdf" ? "Open PDF" : "Download"}<ArrowRight size={14}/></a>
                    </li>)}
                  </ul>
                </section>
              ) : <p className="mt-4 text-sm text-slate-500">No downloadable resources have been added to this lesson yet.</p>)}

              {activeTab === "notes" && <section className="mt-4"><label htmlFor="lesson-notes" className="text-sm font-bold text-slate-900">Your private lesson notes</label><p className="mt-1 text-xs text-slate-500">Notes are saved in this browser for this lesson.</p><textarea id="lesson-notes" value={notesByLesson[selectedLesson._id] || ""} onChange={(event) => { const next = { ...notesByLesson, [selectedLesson._id]: event.target.value }; setNotesByLesson(next); localStorage.setItem("learnsphere-lesson-notes", JSON.stringify(next)); }} rows={8} placeholder="Write down key ideas, questions, or examples…" className="mt-3 w-full resize-y rounded-xl border border-slate-200 p-3 text-sm leading-6 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"/></section>}

              {activeTab === "summary" && (
                <section aria-busy={summarizing} className="mt-4 min-w-0 rounded-2xl border border-indigo-100 bg-white shadow-sm">
                  <header className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-cyan-50 px-5 py-4">
                    <h3 className="flex items-center gap-2 font-bold text-indigo-950"><Sparkles size={18} className="text-indigo-600"/>AI lesson summary</h3>
                    {summaryText && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-teal-800">{currentAnalysis?.source === "video" ? "Video analysis" : "Written lesson"}</span>}
                  </header>
                  <div className="min-w-0 p-4 sm:p-6">
                    {summarizing ? (
                      <p role="status" className="text-sm font-medium text-indigo-700">{selectedLesson.videoUrl ? "Analyzing the lecture video and demonstrations. Longer videos may take a few minutes." : "Reading the lesson and preparing study notes…"}</p>
                    ) : summaryText ? <LectureNotes content={summaryText} /> : (
                      <>
                        {summaryError ? <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{summaryError}</p>
                          : <p className="text-sm text-slate-600">Get a step-by-step walkthrough, a worked example and key takeaways.</p>}
                        <button type="button" onClick={() => void handleSummarizeLesson()} className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">{summaryError ? "Retry analysis" : "Generate summary"}</button>
                      </>
                    )}
                  </div>
                </section>
              )}

              <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {isLessonCompleted(selectedLesson._id)
                      ? "Lesson completed"
                      : "Finished this lesson?"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {isLessonCompleted(selectedLesson._id)
                      ? "Your learning progress has been saved."
                      : "Mark this lesson as complete to update your progress."}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button type="button" disabled={selectedLessonIndex <= 0 || lessonLoading} onClick={() => { const previous = lessons[selectedLessonIndex - 1]; if (previous) void handleSelectLesson(previous); }} className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><ArrowLeft size={14}/>Previous</button>
                  <button
                  type="button"
                  onClick={handleCompleteLesson}
                  disabled={
                    completing || isLessonCompleted(selectedLesson._id)
                  }
                  className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-[11px] font-semibold transition ${
                    isLessonCompleted(selectedLesson._id)
                      ? "cursor-not-allowed bg-emerald-50 text-emerald-700"
                      : "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  }`}
                >
                  {isLessonCompleted(selectedLesson._id) ? (
                    <>
                      <CheckCircle2 size={15} />
                      <span>Completed</span>
                    </>
                  ) : completing ? (
                    "Saving Progress..."
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span className="hidden sm:inline">Mark as Completed</span>
                      <span className="sm:hidden">Complete</span>
                    </>
                  )}
                  </button>
                  <button type="button" disabled={selectedLessonIndex < 0 || selectedLessonIndex >= lessons.length - 1 || lessonLoading} onClick={() => { const next = lessons[selectedLessonIndex + 1]; if (next) void handleSelectLesson(next); }} className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2 py-2.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">Next<ArrowRight size={14}/></button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-[350px] flex-col items-center justify-center text-center">
              <div className="rounded-2xl bg-indigo-50 p-5 text-indigo-600">
                <GraduationCap size={36} />
              </div>
              <h2 className="mt-5 text-xl font-bold text-slate-900">
                Welcome to your learning space
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Select a lesson from the course content to start learning.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default CourseLearning;
