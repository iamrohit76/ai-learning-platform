
import api from "./api";

export interface Lesson {
  _id: string;
  title: string;
  description?: string;
  module: string;
  content: string;
  videoUrl?: string;
  duration: number;
  order: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface LessonResponse {
  success: boolean;
  message?: string;
  count?: number;
  data: Lesson | Lesson[];
}

// GET ALL LESSONS OF A MODULE
export const getLessonsByModule = async (
  moduleId: string
): Promise<Lesson[]> => {
  const response = await api.get<LessonResponse>(
    `/lessons/modules/${moduleId}`
  );

  return Array.isArray(response.data.data)
    ? response.data.data
    : [];
};

// GET LESSON BY ID
export const getLessonById = async (
  lessonId: string
): Promise<Lesson> => {
  const response = await api.get<LessonResponse>(
    `/lessons/${lessonId}`
  );

  if (Array.isArray(response.data.data)) {
    throw new Error("Invalid lesson response.");
  }

  return response.data.data;
};

export default {
  getLessonsByModule,
  getLessonById,
};
