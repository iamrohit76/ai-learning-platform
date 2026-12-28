
import api from "./api";
import type { CourseCertificate, Enrollment } from "./enrollment.service";

export interface CourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  percentage: number;
  isCompleted: boolean;
  lastAccessedAt?: string | null;
  lastAccessedLesson?: {
    _id: string;
    title: string;
    duration: number;
    module: { _id: string; title: string } | null;
  } | null;
}

export interface LessonProgress {
  _id: string;
  student: string;
  course: string;
  module: {
    _id: string;
    title: string;
    order: number;
  };
  lesson: {
    _id: string;
    title: string;
    duration: number;
    order: number;
  };
  isCompleted: boolean;
  watchedSeconds?: number;
  completedAt: string | null;
  lastAccessedAt: string;
}

export interface ProgressDashboardCourse {
  enrollment: Enrollment;
  progress: CourseProgress & { totalModules: number; completedModules: number };
  lastAccessedAt: string | null;
  lastAccessedLesson: CourseProgress["lastAccessedLesson"];
}

export interface DailyProgressPoint {
  date: string;
  count: number;
}

export interface ProgressDashboard {
  summary: {
    enrolledCourses: number;
    completedCourses: number;
    inProgressCourses: number;
    completedLessons: number;
    totalLessons: number;
    overallProgress: number;
    currentStreak: number;
  };
  courses: ProgressDashboardCourse[];
  weeklyActivity: DailyProgressPoint[];
  completedLessonsTrend: DailyProgressPoint[];
  recentActivity: Array<{
    id: string;
    type: "lesson_completed" | "lesson_accessed";
    timestamp: string;
    courseId: string;
    courseTitle: string;
    lessonTitle: string;
    moduleTitle: string;
  }>;
}

export interface LearningHistoryItem {
  _id: string;
  course: { _id: string; title: string; status: string } | null;
  module: { _id: string; title: string; order: number } | null;
  lesson: {
    _id: string;
    title: string;
    duration: number;
    order: number;
  } | null;
  isCompleted: boolean;
  completedAt: string | null;
  lastAccessedAt: string;
}

export interface LearningHistoryPage {
  items: LearningHistoryItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// MARK LESSON AS COMPLETED
export const markLessonCompleted = async (lessonId: string) => {
  const response = await api.post(
    `/progress/lessons/${lessonId}/complete`
  );

  return response.data;
};

export const recordLessonWatchTime = async (
  lessonId: string,
  seconds: number
): Promise<number> => {
  const response = await api.post<ApiResponse<{ watchedSeconds: number }>>(
    `/progress/lessons/${lessonId}/watch-time`,
    { seconds }
  );
  return response.data.data.watchedSeconds;
};

// GET COURSE PROGRESS
export const getCourseProgress = async (
  courseId: string
): Promise<CourseProgress> => {
  const response = await api.get<ApiResponse<CourseProgress>>(
    `/progress/courses/${courseId}`
  );

  return response.data.data;
};

// GET INDIVIDUAL LESSON PROGRESS
export const getLessonProgress = async (
  courseId: string
): Promise<LessonProgress[]> => {
  const response = await api.get<ApiResponse<LessonProgress[]>>(
    `/progress/courses/${courseId}/lessons`
  );

  return response.data.data;
};

export const getProgressDashboard = async (): Promise<ProgressDashboard> => {
  const response = await api.get<ApiResponse<ProgressDashboard>>(
    "/progress/dashboard"
  );
  return response.data.data;
};

export async function claimCertificate(courseId: string) {
  return (await api.post<ApiResponse<CourseCertificate>>(
    `/progress/courses/${courseId}/certificate`
  )).data.data;
}

export const getLearningHistory = async (
  page = 1,
  limit = 10
): Promise<LearningHistoryPage> => {
  const response = await api.get<ApiResponse<LearningHistoryPage>>(
    "/progress/history",
    { params: { page, limit } }
  );
  return response.data.data;
};
