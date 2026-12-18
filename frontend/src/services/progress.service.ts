
import api from "./api";

export interface CourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  percentage: number;
  isCompleted: boolean;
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
  completedAt: string | null;
  lastAccessedAt: string;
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
