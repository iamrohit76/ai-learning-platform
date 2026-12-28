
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

export type LessonInput = { title: string; description: string; content: string; videoUrl: string; duration: number; order: number; isPublished?: boolean };
export const createLesson = async (moduleId: string, input: LessonInput): Promise<Lesson> => {
  const response = await api.post<LessonResponse>(`/lessons/modules/${moduleId}`, input);
  if (Array.isArray(response.data.data)) throw new Error("Invalid lesson response.");
  return response.data.data;
};
export const updateLesson = async (lessonId: string, input: Partial<LessonInput>): Promise<Lesson> => {
  const response = await api.patch<LessonResponse>(`/lessons/${lessonId}`, input);
  if (Array.isArray(response.data.data)) throw new Error("Invalid lesson response.");
  return response.data.data;
};
export const deleteLesson = async (lessonId: string): Promise<void> => { await api.delete(`/lessons/${lessonId}`); };

export default {
  getLessonsByModule,
  getLessonById,
};
